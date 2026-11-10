"""Async SQLAlchemy session + tenant-scoped access helper.

Every business table carries `tenant_id`. The session dependency installs the
active tenant into a Postgres session variable (`app.tenant_id`) so that the
Row Level Security policies in `infra/postgres/policies.sql` enforce isolation
even if an endpoint forgets a filter. On SQLite (demo mode) the filter is
applied in the query layer only.
"""

from __future__ import annotations

from collections.abc import AsyncIterator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    pass


engine = create_async_engine(
    settings.database_url,
    echo=False,
    pool_pre_ping=True,
    connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {},
)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session


async def set_tenant(session: AsyncSession, tenant_id: str) -> None:
    if engine.dialect.name == "postgresql":
        await session.execute(text("SELECT set_config('app.tenant_id', :tid, true)"), {"tid": tenant_id})


async def init_models() -> None:
    from app import models  # noqa: F401  (register mappers)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
