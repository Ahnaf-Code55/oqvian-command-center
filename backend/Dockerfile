# ============================================================================
# AI Business Command Center — hardened native backend image
# (FastAPI compiled to stripped ELF64 .so binaries via Cython + BLA ELF shield).
#
# Multi-stage build:
#   1. builder      — installs Python wheels, strips docstrings/comments,
#                     excludes seed.py, and compiles app/**/*.py to stripped
#                     native ELF64 .so extensions with zero .py/.pyc logic.
#   2. elf-hardener — applies BLA native ELF64 binary shielding across all .so
#                     extensions.
#   3. runtime      — minimal non-root image containing only the venv and
#                     BLA-hardened native .so binaries (no source, no compiler,
#                     no docs, no seed.py, no server header).
# ============================================================================

# --------------------------------------------------------------- builder
FROM python:3.12-slim AS builder

ENV PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /build

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential binutils \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN python -m venv /opt/venv \
    && /opt/venv/bin/pip install --upgrade pip \
    && /opt/venv/bin/pip install -r requirements.txt \
    && python -m venv /opt/build-venv \
    && /opt/build-venv/bin/pip install --no-cache-dir cython setuptools

COPY app ./src_app
COPY compile_native.py ./compile_native.py
RUN /opt/build-venv/bin/python ./compile_native.py /build/src_app /build/compiled

# ---------------------------------------------------------- elf-hardener
FROM node:22-alpine AS elf-hardener
ARG BLA_BACKEND_INTENSITY=maximum
WORKDIR /stage
COPY --from=builder /build/compiled/app ./app
RUN find /stage/app -name "*.so" -exec sh -c \
      'for f; do npx -y bla-agents@3.6.1 protect "$f" --in-place --intensity "${BLA_BACKEND_INTENSITY}"; done' _ {} +

# --------------------------------------------------------------- runtime
FROM python:3.12-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONOPTIMIZE=2 \
    PATH="/opt/venv/bin:$PATH" \
    PORT=8000

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl tini \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 appuser

COPY --from=builder /opt/venv /opt/venv

WORKDIR /app
COPY --from=elf-hardener --chown=appuser:appuser /stage/app ./app

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:${PORT}/api/v1/health/live || exit 1

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --no-server-header --proxy-headers --forwarded-allow-ips='*'"]
