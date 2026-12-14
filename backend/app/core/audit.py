"""
BelieveLedger - Audit Trail & Archival Helper (Core Layer 0).
"""

import gzip
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.storage import minio_service

logger = logging.getLogger(__name__)


async def log_audit(
    db: AsyncSession,
    user_id: Optional[int],
    action: str,
    resource: str,
    details: Optional[dict] = None,
    ip: Optional[str] = None,
) -> None:
    from app.models.audit import AuditLog

    db.add(AuditLog(user_id=user_id, action=action, resource=resource, details=details, ip_address=ip))
    await db.flush()


async def archive_old_audit_logs(db: AsyncSession, retention_days: int = 90) -> dict[str, int]:
    """TT 64/2024 Điều 15:
    Lưu trữ nóng (Hot DB) tối thiểu 90 ngày (3 tháng);
    Định kỳ lưu trữ lạnh (Cold Storage MinIO/Local) tối thiểu 1 năm.
    Archive logs > 90 ngày ra JSON.gz và dọn dẹp bảng nóng.
    Xử lý theo batch để tránh OOM với bảng audit lớn.
    """
    from app.models.audit import AuditLog

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=retention_days)
    total_archived = 0
    batch_size = 10_000

    while True:
        result = await db.execute(
            select(AuditLog)
            .where(AuditLog.created_at < cutoff)
            .order_by(AuditLog.created_at.asc())
            .limit(batch_size)
        )
        old_logs = result.scalars().all()
        if not old_logs:
            break

        log_data = [
            {
                "id": log.id,
                "user_id": log.user_id,
                "action": log.action,
                "resource": log.resource,
                "details": log.details,
                "ip_address": log.ip_address,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in old_logs
        ]

        raw_bytes = json.dumps(log_data, ensure_ascii=False).encode("utf-8")
        compressed = gzip.compress(raw_bytes)

        archive_name = f"audit_archives/audit_{now:%Y%m%d_%H%M%S}_{uuid4().hex[:8]}.json.gz"
        try:
            minio_service.upload_file(compressed, archive_name, content_type="application/gzip")
            ids_to_delete = [log.id for log in old_logs]
            await db.execute(delete(AuditLog).where(AuditLog.id.in_(ids_to_delete)))
            await db.flush()
            total_archived += len(old_logs)
            logger.info("Archived batch of %d audit logs to %s", len(old_logs), archive_name)
        except Exception as exc:
            logger.warning("Audit log archive batch skipped due to storage error: %s", exc)
            break

    if total_archived > 0:
        logger.info("Total archived: %d audit logs older than %d days", total_archived, retention_days)
    return {"archived": total_archived}
