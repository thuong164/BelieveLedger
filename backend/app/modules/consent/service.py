from datetime import datetime, timedelta, timezone
import hashlib
import json
import logging
from typing import Optional

from fastapi import HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.bank_orgs import require_bank_org_context
from app.core.cache import sync_user_version_from_db_query
from app.models import (
    BankOrganization,
    ConsentShare,
    ConsentStatus,
    DataRequest,
    User,
    UserRole,
)

logger = logging.getLogger(__name__)


def compute_consent_audit_hash(
    owner_id: int,
    recipient_id: int,
    bank_org_id: Optional[int],
    shared_fields: dict,
    created_at: datetime | str,
) -> str:
    """Tạo mã băm kiểm toán SHA-256 bất biến thực tế cho ủy quyền chia sẻ dữ liệu (Consent)
    tuân thủ Điều 13 Khoản 3 Luật Các TCTD số 32/2024/QH15 và Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.
    """
    ts_str = created_at.isoformat() if isinstance(created_at, datetime) else str(created_at)
    payload = {
        "owner_id": owner_id,
        "recipient_id": recipient_id,
        "bank_org_id": bank_org_id,
        "shared_fields": shared_fields,
        "created_at": ts_str,
    }
    raw = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


async def backfill_and_expire_consents(db: AsyncSession) -> dict[str, int]:
    """TT 64/2024/TT-NHNN & Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 (Nghị định 356/2025/NĐ-CP):
    1. Backfill expires_at = created_at + 180 ngày cho các consent chưa có expires_at.
    2. Tự động chuyển status = EXPIRED cho các consent ACTIVE đã quá hạn.
    3. Backfill audit_hash SHA-256 thực tế cho các consent chưa có mã băm.
    """
    now = datetime.now(timezone.utc)
    backfilled_count = 0
    expired_count = 0
    hash_backfilled_count = 0

    all_consents_res = await db.execute(select(ConsentShare))
    all_consents = all_consents_res.scalars().all()
    for c in all_consents:
        if c.expires_at is None:
            created = c.created_at or now
            c.expires_at = created + timedelta(days=180)
            backfilled_count += 1
        if not c.audit_hash:
            created = c.created_at or now
            c.audit_hash = compute_consent_audit_hash(
                c.owner_id, c.recipient_id, c.bank_org_id, c.shared_fields, created
            )
            hash_backfilled_count += 1

    active_result = await db.execute(
        select(ConsentShare).where(
            ConsentShare.status == ConsentStatus.ACTIVE,
            ConsentShare.expires_at.is_not(None),
            ConsentShare.expires_at < now,
        )
    )
    for c in active_result.scalars().all():
        c.status = ConsentStatus.EXPIRED
        expired_count += 1

    if backfilled_count > 0 or expired_count > 0:
        await db.flush()
        logger.info(
            "Consent compliance update: %d backfilled, %d expired (TT 64/2024)",
            backfilled_count,
            expired_count,
        )

    return {"backfilled": backfilled_count, "expired": expired_count}


def _filter_passport_by_consent(passport_data: dict, shared_fields: dict) -> dict:
    """Loại bỏ/masking các trường dữ liệu theo phạm vi ủy quyền shared_fields (Tuân thủ Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP). Default-Deny 100%."""
    filtered = dict(passport_data)
    shared = shared_fields or {}
    if shared.get("passport") is not True:
        return {
            "id": filtered.get("id"),
            "passport_code": filtered.get("passport_code"),
            "created_at": filtered.get("created_at"),
            "masked": True,
            "message": "Không có quyền truy cập Credit Passport chi tiết",
        }
    if not (shared.get("health_score") is True or shared.get("financial_health") is True):
        filtered["financial_health_score"] = None
        if "indicators" in filtered and filtered["indicators"]:
            ind = dict(filtered["indicators"])
            for k in ("revenue_stability", "liquidity", "business_efficiency", "financial_discipline"):
                if k in ind:
                    ind[k] = None
            filtered["indicators"] = ind
    if not (shared.get("trust_score") is True or shared.get("data_trust") is True):
        filtered["trust_score"] = None
        if "indicators" in filtered and filtered["indicators"]:
            ind = dict(filtered["indicators"])
            if "data_quality" in ind:
                ind["data_quality"] = None
            filtered["indicators"] = ind
    if shared.get("tax_readiness") is not True:
        filtered["tax_readiness_score"] = None
    if shared.get("cash_flow") is not True:
        filtered["cash_flow_summary"] = None
        filtered["repayment_capacity"] = None
        filtered["safe_credit_limit"] = None
        filtered["monthly_repayment_capacity_vnd"] = None
        filtered["fcfds"] = None
        filtered["net_cash_flow_monthly"] = None
        filtered["family_living_allowance"] = None
        filtered["seasonal_haircut"] = None
        filtered["circuit_breaker_triggered"] = None
        filtered["circuit_breaker_reason"] = None
    return filtered


def _filter_export_by_consent(export_data: dict, shared_fields: dict | None) -> dict:
    """Lọc dữ liệu trích xuất Core Banking theo phạm vi shared_fields (Default-Deny)."""
    filtered = dict(export_data)
    shared = shared_fields or {}
    if not (shared.get("health_score") is True or shared.get("financial_health") is True):
        filtered["financial_health"] = None
    if not (shared.get("trust_score") is True or shared.get("data_trust") is True or shared.get("provenance") is True):
        filtered["trust"] = None
    if shared.get("cash_flow") is not True:
        filtered["cash_flow"] = None
        filtered["forecast"] = None
    if not (shared.get("passport") is True or shared.get("cash_flow") is True):
        filtered["stress_test"] = None
    return filtered


async def _get_active_consent(
    db: AsyncSession,
    *,
    owner_id: int,
    recipient_id: int | None = None,
    bank_org_id: int | None = None,
    consent_id: int | None = None,
) -> ConsentShare | None:
    """Lấy consent ACTIVE mới nhất theo bank org hoặc recipient (thuế)."""
    now = datetime.now(timezone.utc)
    query = select(ConsentShare).where(
        ConsentShare.owner_id == owner_id,
        ConsentShare.status == ConsentStatus.ACTIVE,
        (ConsentShare.expires_at.is_(None)) | (ConsentShare.expires_at > now),
    )
    if consent_id is not None:
        query = query.where(ConsentShare.id == consent_id)
    elif bank_org_id is not None:
        query = query.where(ConsentShare.bank_org_id == bank_org_id)
    elif recipient_id is not None:
        query = query.where(
            ConsentShare.recipient_id == recipient_id,
            ConsentShare.bank_org_id.is_(None),
        )
    else:
        return None
    result = await db.execute(query.order_by(ConsentShare.created_at.desc()).limit(1))
    consent = result.scalar_one_or_none()
    if consent:
        await sync_user_version_from_db_query(db, owner_id)
    return consent


async def _tax_consented_owner_ids(db: AsyncSession, tax_user_id: int) -> list[int]:
    consents = await _active_tax_consents(db, tax_user_id)
    return [consent.owner_id for consent in consents]


async def _active_tax_consents(db: AsyncSession, tax_user_id: int) -> list[ConsentShare]:
    """Return one current direct-tax consent per owner, newest one first."""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(ConsentShare).where(
            ConsentShare.recipient_id == tax_user_id,
            ConsentShare.bank_org_id.is_(None),
            ConsentShare.status == ConsentStatus.ACTIVE,
            (ConsentShare.expires_at.is_(None)) | (ConsentShare.expires_at > now),
        ).order_by(ConsentShare.owner_id, ConsentShare.created_at.desc(), ConsentShare.id.desc())
    )
    latest_by_owner: dict[int, ConsentShare] = {}
    for consent in result.scalars():
        latest_by_owner.setdefault(consent.owner_id, consent)
    return list(latest_by_owner.values())


async def _feedback_for_consents(
    db: AsyncSession,
    consent_ids: list[int],
    *,
    bank_org: Optional[BankOrganization] = None,
) -> dict[int, list[dict]]:
    if not consent_ids:
        return {}
    result = await db.execute(
        select(DataRequest)
        .where(
            DataRequest.consent_id.in_(consent_ids),
            DataRequest.request_type == "appraisal_feedback",
        )
        .order_by(DataRequest.created_at.desc())
    )
    org_ids: set[int] = set()
    rows = list(result.scalars().all())
    for row in rows:
        if row.bank_org_id:
            org_ids.add(row.bank_org_id)
    org_map: dict[int, BankOrganization] = {}
    if bank_org and bank_org.id:
        org_map[bank_org.id] = bank_org
    missing_org_ids = org_ids - set(org_map.keys())
    if missing_org_ids:
        org_res = await db.execute(select(BankOrganization).where(BankOrganization.id.in_(missing_org_ids)))
        for org in org_res.scalars().all():
            org_map[org.id] = org
    grouped: dict[int, list[dict]] = {cid: [] for cid in consent_ids}
    for row in rows:
        if row.consent_id is None:
            continue
        org = org_map.get(row.bank_org_id) if row.bank_org_id else None
        grouped.setdefault(row.consent_id, []).append({
            "id": row.id,
            "message": row.message,
            "status": row.status,
            "created_at": row.created_at.isoformat(),
            "bank_org_id": row.bank_org_id,
            "bank_org_name": org.name if org else None,
            "bank_org_code": org.code if org else None,
        })
    return grouped


async def _resolve_analytics_target_user_id(
    db: AsyncSession,
    user: User,
    request: Request,
    user_id: Optional[int] = None,
) -> int:
    """Xác thực quyền truy cập dữ liệu phân tích chỉ số tài chính (Chống BOLA/IDOR)."""
    if user.role == UserRole.HKD or user_id is None or user_id == user.id:
        return user.id
    if user.role == UserRole.BANK:
        bank_org = await require_bank_org_context(request, user, db)
        consent = await _get_active_consent(db, owner_id=user_id, bank_org_id=bank_org.id)
        if not consent:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Chưa có ủy quyền hợp lệ từ Hộ kinh doanh")
        return user_id
    if user.role == UserRole.TAX:
        consented_ids = await _tax_consented_owner_ids(db, user.id)
        if user_id not in consented_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Chưa có ủy quyền hợp lệ từ Hộ kinh doanh")
        await sync_user_version_from_db_query(db, user_id)
        return user_id
    if user.role == UserRole.ADMIN:
        await sync_user_version_from_db_query(db, user_id)
        return user_id
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền truy cập")
