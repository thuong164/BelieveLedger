from collections.abc import AsyncGenerator
from urllib.parse import urlparse

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


def _get_async_database_url(url: str) -> str:
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql+asyncpg://", 1)
    if cleaned.startswith("postgresql://") and not cleaned.startswith("postgresql+"):
        return cleaned.replace("postgresql://", "postgresql+asyncpg://", 1)
    return cleaned


def _is_supabase(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return "supabase.com" in host or "supabase.co" in host


db_url = _get_async_database_url(settings.database_url)
is_sqlite = db_url.startswith("sqlite")
engine_kwargs: dict = {
    "echo": False,
    "pool_pre_ping": True,
}
if not is_sqlite:
    # Supabase pooler / free-tier: keep the pool small and fail connections fast so
    # hung auth/SSL handshakes cannot exhaust the event loop.
    supabase = _is_supabase(db_url)
    engine_kwargs.update({
        "pool_size": 5 if supabase else 10,
        "max_overflow": 5 if supabase else 20,
        "pool_recycle": 300 if supabase else 1800,
        "pool_timeout": 10,
        "connect_args": {
            "timeout": 10,
            "command_timeout": 30,
            # Required for PgBouncer transaction/session poolers.
            "statement_cache_size": 0,
            "prepared_statement_name_func": lambda: "",
            "server_settings": {
                "statement_timeout": "30000",
                "idle_in_transaction_session_timeout": "30000",
            },
        },
    })

engine = create_async_engine(db_url, **engine_kwargs)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
