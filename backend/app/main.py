from contextlib import asynccontextmanager
import asyncio
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import ENV_FILE_PATH, settings
from app.core.database import Base, engine, _is_supabase, db_url
from app.core.logging_config import configure_logging
from app.core.migrations import run_migrations
from app.modules.accounting.router import router as accounting_router
from app.modules.analytics.router import router as analytics_router
from app.modules.auth.router import router as auth_router
from app.modules.consent.router import router as consent_router
from app.modules.credit.router import router as credit_router
from app.modules.ingestion.router import router as ingestion_router
from app.modules.system.router import router as system_router
from app.modules.tax.router import router as tax_router
from app.modules.transactions.router import router as transactions_router

configure_logging()

logger = logging.getLogger(__name__)

# Startup DB work must not block accepting HTTP forever (Supabase lock/timeouts).
_DB_INIT_TIMEOUT_S = 45.0


async def _init_schema() -> None:
    # Supabase: schema đã apply sẵn - create_all/ALTER trên pooler hay bị lock và
    # đầu độc connection pool (EAUTHTIMEOUT / hung checkout).
    if _is_supabase(db_url):
        logger.info("Supabase detected - skip create_all/migrations on startup")
        return
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    if engine.dialect.name == "postgresql":
        await run_migrations(engine)


async def _seed_demo_background() -> None:
    """Seed nặng chạy nền - không chặn bind port / health."""
    try:
        from app.core.bank_orgs import seed_bank_organizations
        from app.core.database import AsyncSessionLocal
        from app.modules.system.seed import (
            prewarm_demo_caches,
            seed_demo_accounts,
            seed_demo_consents,
            seed_demo_passports,
            seed_demo_transactions,
        )

        async with AsyncSessionLocal() as db:
            await seed_demo_accounts(db)
            await db.commit()
            await seed_demo_transactions(db)
            await seed_bank_organizations(db)
            await seed_demo_consents(db)
            await seed_demo_passports(db)
            await db.commit()
            await prewarm_demo_caches(db)
            logger.info(
                "Demo accounts, transactions, bank orgs, consents & passports ready (background)."
            )
    except Exception:
        logger.exception("Demo seed background task failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Guard: từ chối khởi động production với JWT_SECRET_KEY mặc định (OWASP A02)
    if not settings.debug and settings.jwt_secret_key == "change-me":
        raise RuntimeError(
            "JWT_SECRET_KEY vẫn là giá trị mặc định 'change-me'. "
            f"Đặt JWT_SECRET_KEY trong {ENV_FILE_PATH} hoặc bật DEBUG=true cho môi trường dev."
        )

    async def _startup_db_work() -> None:
        try:
            await asyncio.wait_for(_init_schema(), timeout=_DB_INIT_TIMEOUT_S)
        except asyncio.TimeoutError:
            logger.warning(
                "Database startup init timed out after %.0fs - resetting pool; "
                "schema assumed already applied.",
                _DB_INIT_TIMEOUT_S,
            )
            try:
                await engine.dispose()
            except Exception:
                pass
        except Exception as exc:
            logger.warning("Database startup init warning: %s", exc)
            try:
                await engine.dispose()
            except Exception:
                pass

        if settings.seed_demo_data:
            await _seed_demo_background()

        # Compliance maintenance (TT 64/2024 & Luật 91/2025/QH15 / NĐ 13/2023/NĐ-CP) runs
        # in this startup worker so it never delays the application bind.
        try:
            from app.core.audit import archive_old_audit_logs
            from app.core.database import AsyncSessionLocal
            from app.modules.consent.service import backfill_and_expire_consents

            async with AsyncSessionLocal() as db:
                await backfill_and_expire_consents(db)
                await archive_old_audit_logs(db, retention_days=1825)
                await db.commit()
                logger.info("Compliance maintenance tasks completed.")
        except Exception as exc:
            logger.warning("Compliance maintenance warning: %s", exc)

        # Pre-warm analytical cache cho các tài khoản HKD demo
        try:
            from sqlalchemy import select
            from app.core.database import AsyncSessionLocal
            from app.models import User, UserRole
            from app.modules.analytics.service import (
                compute_financial_health,
                compute_per_metric_trust,
                compute_stress_test,
                compute_trust_score,
                forecast_cash_flow,
                get_cash_flow_summary,
            )

            async with AsyncSessionLocal() as db:
                # Ưu tiên đúng các tài khoản HKD demo được gieo mầm trong seed.py
                result = await db.execute(
                    select(User.id)
                    .where(User.email.in_(["demo-hkd@believeledger.vn", "demo-hkd2@believeledger.vn", "demo-hkd3@believeledger.vn"]))
                    .order_by(User.id.asc())
                )
                hkd_ids = list(result.scalars().all())
                if not hkd_ids:
                    fallback_res = await db.execute(
                        select(User.id).where(User.role == UserRole.HKD).order_by(User.id.asc()).limit(3)
                    )
                    hkd_ids = list(fallback_res.scalars().all())
                for uid in hkd_ids:
                    await get_cash_flow_summary(db, uid, days=0)
                    await get_cash_flow_summary(db, uid, days=90)
                    await compute_financial_health(db, uid)
                    await forecast_cash_flow(db, uid, horizon=30)
                    await compute_stress_test(db, uid)
                    await compute_trust_score(db, uid)
                    await compute_per_metric_trust(db, uid)
                logger.info("Pre-warmed analytical cache for %d HKD demo accounts.", len(hkd_ids))
        except Exception as exc:
            logger.warning("Pre-warm cache background warning: %s", exc)

    _background_tasks: set[asyncio.Task] = set()

    # Không await schema/seed - bind HTTP ngay, tránh treo Supabase lock/auth.
    task_db = asyncio.create_task(_startup_db_work())
    _background_tasks.add(task_db)
    task_db.add_done_callback(_background_tasks.discard)

    async def _ml_bootstrap():
        try:
            from app.modules.ingestion.classifier import get_transaction_classifier
            await asyncio.to_thread(get_transaction_classifier)
            logger.info("ML Transaction Classifier bootstrapped successfully.")
        except Exception as exc:
            logger.warning("ML Classifier bootstrap warning: %s", exc)

    task_ml = asyncio.create_task(_ml_bootstrap())
    _background_tasks.add(task_ml)
    task_ml.add_done_callback(_background_tasks.discard)

    yield
    try:
        await engine.dispose()
    except Exception:
        pass


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Nền tảng BelieveLedger - Core 1 (Dữ liệu) & Core 2 (Dịch vụ tài chính)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-Bank-Org-Id",
        "Accept",
        "Origin",
        "X-Requested-With",
    ],
)

for domain_router in (
    auth_router,
    ingestion_router,
    transactions_router,
    accounting_router,
    analytics_router,
    consent_router,
    credit_router,
    tax_router,
    system_router,
):
    app.include_router(domain_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "features": [
            "Data Ingestion & Normalization",
            "Transaction Classification",
            "Data Trust Engine",
            "Cash Flow Analytics & Forecast",
            "Financial Health Engine",
            "Credit Passport",
            "Consent Sharing Hub",
            "S1a-HKD Export",
            "Bank & Tax Portals",
            "Audit Logging",
        ],
    }


@app.get("/health")
async def health():
    from app.core.storage import minio_service

    return {
        "status": "healthy",
        "minio": "connected" if minio_service.ready else "disconnected",
    }
