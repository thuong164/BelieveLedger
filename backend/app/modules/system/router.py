import logging

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_roles
from app.core.storage import minio_service
from app.models import AuditLog, Document, Transaction, User, UserRole

logger = logging.getLogger(__name__)

router = APIRouter(tags=["system"])


@router.get("/admin/audit-logs")
async def audit_logs(
    user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100))
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "resource": log.resource,
            "details": log.details,
            "created_at": log.created_at.isoformat(),
        }
        for log in result.scalars().all()
    ]


@router.get("/admin/stats")
async def admin_stats(
    user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    users_c = await db.execute(select(func.count()).select_from(User))
    txs_c = await db.execute(select(func.count()).select_from(Transaction))
    docs_c = await db.execute(select(func.count()).select_from(Document))
    return {
        "users": users_c.scalar() or 0,
        "transactions": txs_c.scalar() or 0,
        "documents": docs_c.scalar() or 0,
    }


@router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    """Health check: xác nhận API + DB đều hoạt động (fail-fast, không giữ pool)."""
    db_ok = False
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception as exc:
        logger.warning("Health check DB failed: %s", exc)

    return {
        "status": "ok" if db_ok else "degraded",
        "service": "BelieveLedger API",
        "database": "ok" if db_ok else "unreachable",
        "minio": "ok" if minio_service.ready else "fallback_local",
    }
