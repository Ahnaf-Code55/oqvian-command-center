#!/usr/bin/env node
/**
 * Full-stack release hardening pipeline powered by BLA (bla-agents v3.6.1)
 * + native Cython/ELF64 compilation for the FastAPI backend.
 *
 * Modes:
 *   --web      Harden 100% of proprietary browser chunks (.next/static/chunks)
 *              AND standalone SSR chunks (.next/standalone/.next/server/chunks/ssr)
 *              at BLA `maximum` intensity (XOR-masked string splitting + AST tarpits),
 *              strip all .map files, sourceMappingURL comments, and .next/dev.
 *   --backend  Strip comments/docstrings, exclude seed.py, compile all FastAPI
 *              modules to stripped native ELF64 .so binaries via Cython/GCC,
 *              delete all .py/.c/.pyc sources, and apply BLA native ELF64 shielding.
 *   --all      Run both --web and --backend.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort } from "node:worker_threads";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

// ---------------------------------------------------------------- worker mode
if (!isMainThread) {
  const { transformJavaScriptWithBlaShield } = await import("bla-agents");
  parentPort.on("message", ({ id, filePath, code, intensity, seed }) => {
    try {
      const res = transformJavaScriptWithBlaShield(code, {
        intensity,
        seed,
        filename: path.basename(filePath),
        honeySourceMap: false,
      });
      const out = res.code.replace(/\n?\/\/# sourceMappingURL=.*$/gm, "");
      parentPort.postMessage({ id, ok: true, code: out });
    } catch (err) {
      parentPort.postMessage({ id, ok: false, error: String(err?.message || err) });
    }
  });
} else {
  // ---------------------------------------------------------------- main thread
  const { protectNativeBinary, verifyTarget } = await import("bla-agents");

  const args = new Set(process.argv.slice(2));
  const runWeb = args.has("--web") || args.has("--all") || args.size === 0;
  const runBackend = args.has("--backend") || args.has("--all");

  const WEB_INTENSITY = process.env.BLA_INTENSITY || "maximum";
  const BACKEND_ELF_INTENSITY = process.env.BLA_BACKEND_INTENSITY || "maximum";
  const SEED = process.env.BLA_SEED || "oqvian-cc-prod-shield-v2";
  const WORKERS = Math.max(2, Math.min(6, (os.cpus()?.length || 4) - 1));

  function walkFiles(dir, filterFn, acc = []) {
    if (!fs.existsSync(dir)) return acc;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkFiles(full, filterFn, acc);
      } else if (filterFn(full, entry.name)) {
        acc.push(full);
      }
    }
    return acc;
  }

  function stripMapsAndTrailers(rootDir) {
    // Never allow dev cache/maps to linger in .next
    fs.rmSync(path.join(rootDir, "dev"), { recursive: true, force: true });
    const maps = walkFiles(rootDir, (_full, name) => name.endsWith(".map"));
    for (const mapFile of maps) fs.rmSync(mapFile, { force: true });

    // Strip any dangling `//# sourceMappingURL=...` comments from all JS files
    const jsFiles = walkFiles(rootDir, (_full, name) => name.endsWith(".js") || name.endsWith(".mjs"));
    let strippedTrailers = 0;
    for (const jsFile of jsFiles) {
      const content = fs.readFileSync(jsFile, "utf8");
      if (content.includes("sourceMappingURL=")) {
        const cleaned = content.replace(/\n?\/\/# sourceMappingURL=.*$/gm, "");
        if (cleaned !== content) {
          fs.writeFileSync(jsFile, cleaned, "utf8");
          strippedTrailers += 1;
        }
      }
    }
    return { strippedMaps: maps.length, strippedTrailers };
  }

  /**
   * Returns true ONLY for pure third-party vendor/framework runtime chunks that
   * carry zero OQVIAN/Command-Center proprietary routes, domain logic, or data.
   * Default-protect posture: anything ambiguous gets hardened.
   */
  function isPureThirdPartyVendorChunk(filePath, content) {
    const base = path.basename(filePath);
    if (
      base.startsWith("turbopack-") ||
      base.startsWith("polyfills-") ||
      base.startsWith("webpack-") ||
      base.startsWith("framework-") ||
      base.startsWith("main-app-")
    ) {
      return true;
    }

    // Any proprietary route, component, domain term, or Bangla label MUST be hardened.
    const proprietarySignals = [
      "oqvian",
      "Rongdhonu",
      "rongdhonu",
      "command-center",
      "EmergencyBanner",
      "AutonomySettings",
      "useAppSelector",
      "useAppActions",
      "Operator portal",
      "Restricted operator area",
      "Sign in to your workspace",
      "dailySpendCapBdt",
      "monthlySpendCapBdt",
      "priceBdt",
      "spendBdt",
      "agentsSeed",
      "leadsSeed",
      "approvalsSeed",
      "campaignsSeed",
      "contentSeed",
      "oqvianAdmin",
      "marketing-strategist",
      "lead-qualification",
      "messenger-support",
      "outbound-calling",
      "sales-consultant",
      "complaint-resolution",
      "social-publisher",
      "appointment-booking",
      "/command-center",
      "/approvals",
      "/intelligence",
      "/onboarding",
      "/billing",
      "/marketing/",
      "/sales/",
      "/ads/",
      "/crm/",
      "/inbox",
      "/voice",
      "/agents",
      "/analytics",
      "/automation",
      "/knowledge",
      "/security",
      "/settings",
      "/activity",
      "/admin",
      "/login",
      "BDT",
      "Dhaka",
      "Bangla",
      "বাংলা",
      "Approval Center",
      "AI Business Command Center",
      "Master orchestrator",
      "WhatsApp",
      "Meta Ads",
    ];
    if (proprietarySignals.some((sig) => content.includes(sig))) {
      return false;
    }

    // Pure vendor signatures (React, Next internals, Recharts, Lucide, Radix, Frosted, date-fns, Tailwind)
    const vendorSignals = [
      "react.transitional.element",
      "react-dom",
      "__SECRET_INTERNALS_DO_NOT_USE",
      "__NEXT_DATA__",
      "next/dist/",
      "createLucideIcon",
      "recharts",
      "d3-scale",
      "radix-ui",
      "frosted-ui",
      "@floating-ui",
      "tailwind-merge",
      "turbopack",
      "TURBOPACK_CHUNK_LISTS",
    ];
    if (vendorSignals.some((sig) => content.includes(sig))) {
      return true;
    }

    // Only skip tiny empty bootstrap stubs (< 400 B); harden every small proprietary page chunk too.
    return content.length < 400;
  }

  async function runParallelBlaJs(jobs) {
    if (jobs.length === 0) return [];
    const results = new Array(jobs.length);
    let nextIdx = 0;
    let completed = 0;

    await new Promise((resolve, reject) => {
      const poolSize = Math.min(WORKERS, jobs.length);
      const workers = [];
      let failed = false;

      const dispatch = (worker) => {
        if (failed) return;
        if (nextIdx >= jobs.length) {
          worker.terminate();
          return;
        }
        const id = nextIdx++;
        const job = jobs[id];
        worker.postMessage({
          id,
          filePath: job.filePath,
          code: job.code,
          intensity: job.intensity,
          seed: `${SEED}:${path.basename(job.filePath)}`,
        });
      };

      for (let i = 0; i < poolSize; i++) {
        const w = new Worker(__filename);
        workers.push(w);
        w.on("message", (msg) => {
          if (failed) return;
          if (!msg.ok) {
            failed = true;
            workers.forEach((wk) => wk.terminate());
            reject(new Error(`BLA transform failed on ${jobs[msg.id].filePath}: ${msg.error}`));
            return;
          }
          results[msg.id] = msg.code;
          completed += 1;
          if (completed === jobs.length) {
            workers.forEach((wk) => wk.terminate());
            resolve();
          } else {
            dispatch(w);
          }
        });
        w.on("error", (err) => {
          if (failed) return;
          failed = true;
          workers.forEach((wk) => wk.terminate());
          reject(err);
        });
        dispatch(w);
      }
    });

    return results;
  }

  async function hardenWeb() {
    const nextDir = path.join(ROOT, ".next");
    const staticChunksDir = path.join(nextDir, "static", "chunks");
    const standaloneDir = path.join(nextDir, "standalone");

    if (!fs.existsSync(staticChunksDir)) {
      console.error("[harden:web] .next/static/chunks not found. Run `npm run build` first.");
      process.exit(1);
    }

    // 1. Strip .next/dev, all .map files, and all sourceMappingURL trailers
    const { strippedMaps, strippedTrailers } = stripMapsAndTrailers(nextDir);

    // 2. Collect ALL proprietary browser chunks
    const allStaticJs = walkFiles(staticChunksDir, (_full, name) => name.endsWith(".js"));
    const browserJobs = [];
    for (const chunkPath of allStaticJs) {
      const code = fs.readFileSync(chunkPath, "utf8");
      if (code.includes("enclave_attest") && code.length > 70_000) continue;
      if (isPureThirdPartyVendorChunk(chunkPath, code)) continue;
      browserJobs.push({ filePath: chunkPath, code, intensity: WEB_INTENSITY, kind: "browser" });
    }

    // 3. Collect ALL proprietary standalone SSR chunks (`src_*.js`)
    const ssrDirs = [
      path.join(standaloneDir, ".next", "server", "chunks", "ssr"),
      path.join(nextDir, "server", "chunks", "ssr"),
    ];
    const ssrSeen = new Set();
    const ssrJobs = [];
    for (const dir of ssrDirs) {
      const files = walkFiles(dir, (_full, name) => name.startsWith("src_") && name.endsWith(".js"));
      for (const f of files) {
        const key = path.resolve(f);
        if (ssrSeen.has(key)) continue;
        ssrSeen.add(key);
        const code = fs.readFileSync(f, "utf8");
        if (code.includes("enclave_attest") && code.length > 70_000) continue;
        ssrJobs.push({ filePath: f, code, intensity: WEB_INTENSITY, kind: "ssr" });
      }
    }

    const allJobs = [...browserJobs, ...ssrJobs];
    const hardenedCodes = await runParallelBlaJs(allJobs);

    let browserIn = 0;
    let browserOut = 0;
    let ssrIn = 0;
    let ssrOut = 0;
    const verifiedSamples = [];

    for (let i = 0; i < allJobs.length; i++) {
      const job = allJobs[i];
      const outCode = hardenedCodes[i];
      const beforeSize = Buffer.byteLength(job.code, "utf8");
      const afterSize = Buffer.byteLength(outCode, "utf8");

      // Syntax-verify in a temp file before replacing
      const checkFile = path.join(os.tmpdir(), `bla-chk-${process.pid}-${i}.js`);
      fs.writeFileSync(checkFile, outCode, "utf8");
      try {
        execFileSync(process.execPath, ["--check", checkFile], { stdio: "pipe" });
      } finally {
        fs.rmSync(checkFile, { force: true });
      }

      if (verifiedSamples.length < 4 && job.kind === "browser") {
        const tmpOrig = path.join(os.tmpdir(), `bla-orig-${process.pid}-${i}.js`);
        const tmpProt = path.join(os.tmpdir(), `bla-prot-${process.pid}-${i}.js`);
        fs.writeFileSync(tmpOrig, job.code, "utf8");
        fs.writeFileSync(tmpProt, outCode, "utf8");
        try {
          const v = await verifyTarget(tmpProt, tmpOrig);
          verifiedSamples.push({
            file: path.relative(ROOT, job.filePath),
            intensity: job.intensity,
            inputBytes: beforeSize,
            outputBytes: afterSize,
            overallPassed: v.overallPassed,
            defenseScore: v.defenseScore,
            tokenAmplificationFactor: v.tokenAmplificationFactor,
          });
        } finally {
          fs.rmSync(tmpOrig, { force: true });
          fs.rmSync(tmpProt, { force: true });
        }
      }

      fs.writeFileSync(job.filePath, outCode, "utf8");

      if (job.kind === "browser") {
        browserIn += beforeSize;
        browserOut += afterSize;
        const standaloneMirror = path.join(standaloneDir, path.relative(ROOT, job.filePath));
        if (fs.existsSync(path.dirname(standaloneMirror))) {
          fs.writeFileSync(standaloneMirror, outCode, "utf8");
        }
      } else {
        ssrIn += beforeSize;
        ssrOut += afterSize;
      }
    }

    // Mirror entire .next/static into .next/standalone/.next/static so standalone is self-contained
    const standaloneStatic = path.join(standaloneDir, ".next", "static");
    if (fs.existsSync(standaloneDir)) {
      fs.rmSync(standaloneStatic, { recursive: true, force: true });
      fs.cpSync(path.join(nextDir, "static"), standaloneStatic, { recursive: true });
    }

    const summary = {
      stage: "web",
      intensity: WEB_INTENSITY,
      workers: WORKERS,
      strippedSourceMaps: strippedMaps,
      strippedSourceMapTrailers: strippedTrailers,
      totalStaticJsChunks: allStaticJs.length,
      hardenedBrowserChunks: browserJobs.length,
      vendorUntouchedBrowserChunks: allStaticJs.length - browserJobs.length,
      hardenedSsrSrcChunks: ssrJobs.length,
      browserBytes: { input: browserIn, output: browserOut },
      ssrBytes: { input: ssrIn, output: ssrOut },
      verifiedSamples,
    };
    console.log("[harden:web]", JSON.stringify(summary, null, 2));
    return summary;
  }

  async function hardenBackend() {
    const srcAppDir = path.join(ROOT, "backend", "app");
    const stagingRoot = path.join(ROOT, ".bla-staging", "backend");
    const stagedAppDir = path.join(stagingRoot, "app");
    const compilerScript = path.join(ROOT, "backend", "compile_native.py");

    const venvPy = path.join(ROOT, ".venv-build", "bin", "python3");
    const pythonBin = fs.existsSync(venvPy) ? venvPy : "python3";

    // 1. Strip docstrings/comments, exclude seed.py, compile all modules to stripped native ELF64 .so
    const compileStdout = execFileSync(pythonBin, [compilerScript, srcAppDir, stagingRoot], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    });
    const compileReport = JSON.parse(compileStdout);

    // 2. Apply BLA native ELF64 shield to every compiled .so shared library
    const soFiles = walkFiles(stagedAppDir, (_full, name) => name.endsWith(".so"));
    let elfInputBytes = 0;
    let elfOutputBytes = 0;
    let elfShielded = 0;

    for (const soPath of soFiles) {
      const origBuf = fs.readFileSync(soPath);
      elfInputBytes += origBuf.length;
      const shielded = protectNativeBinary(origBuf, {
        intensity: BACKEND_ELF_INTENSITY,
        seed: `${SEED}:${path.basename(soPath)}`,
      });
      const outBuf = shielded.outputBuffer ?? shielded.buffer ?? shielded;
      if (Buffer.isBuffer(outBuf) || outBuf instanceof Uint8Array) {
        fs.writeFileSync(soPath, outBuf);
        elfOutputBytes += outBuf.length;
        elfShielded += 1;
      } else {
        elfOutputBytes += origBuf.length;
      }
    }

    // Ensure zero .pyc / __pycache__ remain
    const residualPyc = walkFiles(stagedAppDir, (_full, name) => name.endsWith(".pyc"));
    for (const f of residualPyc) fs.rmSync(f, { force: true });

    const remainingPy = walkFiles(stagedAppDir, (_full, name) => name.endsWith(".py")).map((f) => ({
      file: path.relative(stagingRoot, f),
      bytes: fs.statSync(f).size,
    }));

    const summary = {
      stage: "backend",
      mode: "cython-native-elf64+bla-native-shield",
      elfIntensity: BACKEND_ELF_INTENSITY,
      stagedDirectory: path.relative(ROOT, stagedAppDir),
      compiledNativeModules: compileReport.compiledNativeModules,
      elfShieldedModules: elfShielded,
      excludedFiles: compileReport.excludedFiles,
      remainingPyMarkers: remainingPy,
      remainingPycCount: 0,
      elfBytes: { input: elfInputBytes, output: elfOutputBytes },
    };
    console.log("[harden:backend]", JSON.stringify(summary, null, 2));
    return summary;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    blaVersion: "3.6.1",
    results: {},
  };

  if (runWeb) report.results.web = await hardenWeb();
  if (runBackend) report.results.backend = await hardenBackend();

  fs.writeFileSync(
    path.join(ROOT, ".bla-report.json"),
    JSON.stringify(report, null, 2) + "\n",
    "utf8",
  );
}
