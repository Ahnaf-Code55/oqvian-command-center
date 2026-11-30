#!/usr/bin/env python3
"""Compile backend/app Python modules into stripped native ELF64 .so extensions.

Pipeline:
  1. Copy backend/app into the target staging directory (excluding seed.py,
     tests, caches, and databases).
  2. Strip 100% of docstrings and comments via Python AST.
  3. Compile every non-empty .py module into a native ELF64 shared object (.so)
     via Cython + GCC (-O2 -s -g0 -fno-ident -fvisibility=hidden).
  4. Strip internal symbols (`strip --strip-unneeded`, retaining only PyInit_*).
  5. Delete all .py source files (retaining only 0-byte __init__.py package
     markers where needed), .c files, build artifacts, and __pycache__/*.pyc.
"""

from __future__ import annotations

import ast
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from Cython.Build import cythonize
from Cython.Compiler import Options as CythonOptions
from setuptools import Extension
from setuptools.dist import Distribution

CythonOptions.docstrings = False
CythonOptions.emit_code_comments = False


EXCLUDED_FILES = {"seed.py"}
XOR_STRING_MODULES = {"orchestrator.py", "llm_gateway.py"}


class _XorStringTransformer(ast.NodeTransformer):
    """Mask long proprietary string literals (LLM prompts, intent guard regexes,
    provider URLs) as XORed byte sequences before Cython compiles them so
    Cython's LZSS .rodata pool never stores plaintext prompt/regex literals."""

    def __init__(self, key_seed: int) -> None:
        self._key = key_seed & 0xFF or 0xA7
        self.masked_count = 0

    def visit_JoinedStr(self, node: ast.JoinedStr) -> ast.AST:
        # Leave f-strings intact to preserve formatting semantics.
        return node

    def visit_Constant(self, node: ast.Constant) -> ast.AST:
        if isinstance(node.value, str) and len(node.value) >= 20:
            raw = node.value.encode("utf-8")
            key = (self._key + self.masked_count * 17) & 0xFF or 0x5A
            enc = bytes((b ^ ((key + i * 31) & 0xFF)) for i, b in enumerate(raw))
            self.masked_count += 1
            return ast.Call(
                func=ast.Name(id="_rx_d", ctx=ast.Load()),
                args=[ast.Constant(value=enc), ast.Constant(value=key)],
                keywords=[],
            )
        return node


def _inject_xor_decoder(tree: ast.Module) -> None:
    helper = ast.parse(
        "def _rx_d(_b: bytes, _k: int) -> str:\n"
        "    return bytes((v ^ ((_k + i * 31) & 0xFF)) for i, v in enumerate(_b)).decode('utf-8')\n"
    ).body[0]
    insert_at = 0
    for idx, stmt in enumerate(tree.body):
        if isinstance(stmt, ast.ImportFrom) and stmt.module == "__future__":
            insert_at = idx + 1
    tree.body.insert(insert_at, helper)


def _strip_docstrings(node: ast.AST) -> None:
    if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
        if (
            node.body
            and isinstance(node.body[0], ast.Expr)
            and isinstance(node.body[0].value, ast.Constant)
            and isinstance(node.body[0].value.value, str)
        ):
            if len(node.body) == 1:
                node.body[0] = ast.Pass()
            else:
                node.body.pop(0)
    for child in ast.iter_child_nodes(node):
        _strip_docstrings(child)


def strip_source_file(src: Path, dest: Path) -> bool:
    """Copy a Python module with all comments and docstrings removed (and
    proprietary prompt/regex strings XOR-masked in sensitive service modules).

    Returns True if the resulting module contains executable code (should be
    compiled to native .so), False if it is an empty package marker.
    """
    raw = src.read_text(encoding="utf-8")
    tree = ast.parse(raw)
    _strip_docstrings(tree)
    if src.name in XOR_STRING_MODULES:
        transformer = _XorStringTransformer(sum(src.name.encode()))
        tree = transformer.visit(tree)
        if transformer.masked_count > 0:
            _inject_xor_decoder(tree)
    ast.fix_missing_locations(tree)
    cleaned = ast.unparse(tree).strip()
    dest.parent.mkdir(parents=True, exist_ok=True)
    if src.name == "__init__.py" and cleaned in {"", "pass"}:
        dest.write_text("", encoding="utf-8")
        return False
    dest.write_text(cleaned + "\n", encoding="utf-8")
    return True


def compile_tree(src_app: Path, out_root: Path) -> dict[str, object]:
    out_app = out_root / "app"
    work_dir = out_root / "_cython_work"
    shutil.rmtree(out_app, ignore_errors=True)
    shutil.rmtree(work_dir, ignore_errors=True)
    out_app.mkdir(parents=True, exist_ok=True)
    work_dir.mkdir(parents=True, exist_ok=True)

    staged_app = work_dir / "app"
    compile_targets: list[tuple[str, Path, Path]] = []
    empty_inits: list[Path] = []
    skipped: list[str] = []

    for py_file in sorted(src_app.rglob("*.py")):
        if "__pycache__" in py_file.parts:
            continue
        rel = py_file.relative_to(src_app)
        if py_file.name in EXCLUDED_FILES:
            skipped.append(str(rel))
            continue
        staged_py = staged_app / rel
        has_code = strip_source_file(py_file, staged_py)
        if not has_code:
            marker = out_app / rel
            marker.parent.mkdir(parents=True, exist_ok=True)
            marker.write_text("", encoding="utf-8")
            empty_inits.append(marker)
            continue

        parts = list(rel.with_suffix("").parts)
        mod_name = "app." + ".".join(parts)
        compile_targets.append((mod_name, staged_py, rel))

    # Build Cython extensions in parallel inside work_dir
    prev_cwd = Path.cwd()
    os.chdir(work_dir)
    try:
        extensions = [
            Extension(
                name=mod_name,
                sources=[str(staged_py.relative_to(work_dir))],
                extra_compile_args=[
                    "-O2",
                    "-g0",
                    "-fno-ident",
                    "-fvisibility=hidden",
                    "-Wno-unused-function",
                    "-Wno-unreachable-code",
                ],
                extra_link_args=["-Wl,-s"],
            )
            for mod_name, staged_py, _ in compile_targets
        ]

        ext_modules = cythonize(
            extensions,
            nthreads=min(4, os.cpu_count() or 2),
            quiet=True,
            compiler_directives={
                "language_level": "3",
                "binding": True,
                "embedsignature": False,
                "linetrace": False,
                "always_allow_keywords": True,
                "annotation_typing": False,
            },
        )

        dist = Distribution({"name": "oqvian_native", "ext_modules": ext_modules})
        cmd = dist.get_command_obj("build_ext")
        cmd.inplace = True
        cmd.parallel = min(4, os.cpu_count() or 2)
        cmd.ensure_finalized()
        cmd.run()
    finally:
        os.chdir(prev_cwd)

    # Move compiled .so binaries to out_app and strip symbols
    compiled_so: list[str] = []
    strip_bin = shutil.which("strip")
    for so_file in sorted(staged_app.rglob("*.so")):
        rel = so_file.relative_to(staged_app)
        dest_so = out_app / rel
        dest_so.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(so_file, dest_so)
        if strip_bin:
            subprocess.run([strip_bin, "--strip-unneeded", str(dest_so)], check=True)
        compiled_so.append(str(rel))

    # Wipe build temp dir and guarantee zero .pyc / __pycache__ remain
    shutil.rmtree(work_dir, ignore_errors=True)
    for cache_dir in list(out_app.rglob("__pycache__")):
        shutil.rmtree(cache_dir, ignore_errors=True)
    for pyc in list(out_app.rglob("*.pyc")):
        pyc.unlink(missing_ok=True)

    return {
        "compiledNativeModules": len(compiled_so),
        "emptyPackageMarkers": len(empty_inits),
        "excludedFiles": skipped,
        "outputDir": str(out_app),
        "modules": compiled_so,
    }


def main() -> None:
    if len(sys.argv) != 3:
        print("Usage: compile_native.py <src_app_dir> <out_root_dir>", file=sys.stderr)
        sys.exit(2)
    src_app = Path(sys.argv[1]).resolve()
    out_root = Path(sys.argv[2]).resolve()
    report = compile_tree(src_app, out_root)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
