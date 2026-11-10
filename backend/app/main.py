"""FastAPI application entrypoint.

Boots cleanly with zero external credentials: SQLite database, demo seed data,
and adapters that honestly report `not_configured`. Real credentials upgrade
the same process to live operation without a code change.
"""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.api.v1.router import api_router
from app.core.config import settings
from app.services.adapters import IntegrationNotConfigured

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("oqvian")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Create tables, then seed the demo tenant only in demo mode.

    Production never auto-seeds: it expects migrations to have run and real
    data to exist. Demo mode is the only path that writes fixture rows.
    """
    from app.db.session import init_models

    await init_models()
    log.info(
        "%s v%s starting · env=%s · demo_mode=%s · llm=%s",
        settings.vendor_name,
        __version__,
        settings.env,
        settings.demo_mode,
        settings.llm_provider,
    )

    if settings.demo_mode:
        from app.seed import seed_if_empty

        counts = await seed_if_empty()
        if counts:
            log.info("demo tenant seeded: %s", counts)
        else:
            log.info("demo tenant already present; skipping seed")

    yield


app = FastAPI(
    title=settings.app_name,
    version=__version__,
    description=(
        "Backend for the OQVIAN AI Business Command Center. Demo mode boots with "
        "SQLite and no external credentials; every integration reports its real "
        "configuration state."
    ),
    docs_url="/docs" if settings.env != "production" else None,
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(IntegrationNotConfigured)
async def integration_not_configured_handler(_: Request, exc: IntegrationNotConfigured) -> JSONResponse:
    """Never turn a missing credential into a fake success."""
    return JSONResponse(
        status_code=409,
        content={"detail": str(exc), "code": "integration_not_configured", "simulated": False},
    )


@app.get("/")
async def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "vendor": settings.vendor_name,
        "version": __version__,
        "docs": "/docs" if settings.env != "production" else "disabled",
        "api": settings.api_v1_prefix,
    }


app.include_router(api_router, prefix=settings.api_v1_prefix)
