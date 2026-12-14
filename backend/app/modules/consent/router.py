from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.bank_orgs import (
    bank_org_out,
    portal_user_for_bank_org,
    resolve_bank_org,
    seed_bank_organizations,
)
from app.core.cache import bump_user_data_version_db
from app.core.database import get_db
from app.core.security import require_roles
from app.models import (
    BankOrganization,
    ConsentShare,
    ConsentStatus,
    DataRequest,
    User,
    UserRole,
)
from app.modules.consent.schemas import ConsentCreate, DataRequestRespond
from app.modules.consent.service import _feedback_for_consents, compute_consent_audit_hash

router = APIRouter()


@router.post("/consent/share")
async def share_consent(
    data: ConsentCreate,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    bank_org: BankOrganization | None = None
    recipient: User | None = None

    if data.bank_org_id:
        bank_org = await resolve_bank_org(db, bank_org_id=data.bank_org_id)
        if not bank_org:
            raise HTTPException(status_code=400, detail="Không tìm thấy tổ chức ngân hàng")
        recipient = await portal_user_for_bank_org(db, bank_org.id)
    elif data.recipient_email:
        bank_org = await resolve_bank_org(db, contact_email=str(data.recipient_email))
        if bank_org:
            recipient = await portal_user_for_bank_org(db, bank_org.id)
        else:
            result = await db.execute(select(User).where(User.email == data.recipient_email))
            recipient = result.scalar_one_or_none()
            if not recipient:
                email_lower = str(data.recipient_email).lower()
                if any(t in email_lower for t in ["tax", "thue", "gdt", "chucuc"]):
                    tax_res = await db.execute(select(User).where(User.role == UserRole.TAX))
                    recipient = tax_res.scalars().first()

    if bank_org and not recipient:
        raise HTTPException(status_code=400, detail="Chưa cấu hình tài khoản portal cho ngân hàng này")
    if not recipient or recipient.role not in (UserRole.BANK, UserRole.TAX):
        raise HTTPException(status_code=400, detail="Người nhận phải là tài khoản ngân hàng hoặc thuế")

    MAX_CONSENT_DAYS = 180  # TT 64/2024/TT-NHNN Điều 13
    requested_days = data.expires_days or 90
    if requested_days > MAX_CONSENT_DAYS:
        raise HTTPException(
            status_code=400,
            detail=f"Thời hạn chia sẻ dữ liệu (consent) tối đa là {MAX_CONSENT_DAYS} ngày theo Thông tư 64/2024/TT-NHNN.",
        )
    if requested_days <= 0:
        raise HTTPException(status_code=400, detail="Thời hạn chia sẻ dữ liệu phải từ 1 đến 180 ngày.")

    if not data.shared_fields:
        raise HTTPException(status_code=400, detail="Phải chọn ít nhất một mục dữ liệu để chia sẻ.")

    expires_at = datetime.now(timezone.utc) + timedelta(days=requested_days)
    now = datetime.now(timezone.utc)

    existing_query = select(ConsentShare).where(
        ConsentShare.owner_id == user.id,
        ConsentShare.status == ConsentStatus.ACTIVE,
        (ConsentShare.expires_at.is_(None)) | (ConsentShare.expires_at > now),
    )
    if bank_org:
        existing_query = existing_query.where(ConsentShare.bank_org_id == bank_org.id)
    else:
        existing_query = existing_query.where(
            ConsentShare.recipient_id == recipient.id,
            ConsentShare.bank_org_id.is_(None),
        )
    existing_result = await db.execute(existing_query.order_by(ConsentShare.created_at.desc()))
    existing_consents = existing_result.scalars().all()
    if existing_consents:
        consent = existing_consents[0]
        for dup in existing_consents[1:]:
            dup.status = ConsentStatus.REVOKED
            dup.revoked_at = now
        consent.shared_fields = data.shared_fields
        consent.expires_at = expires_at
        consent.recipient_id = recipient.id
        if bank_org:
            consent.bank_org_id = bank_org.id
        consent.audit_hash = compute_consent_audit_hash(
            user.id, recipient.id, bank_org.id if bank_org else None, data.shared_fields, consent.created_at or now
        )
        action = "consent_update"
    else:
        audit_hash = compute_consent_audit_hash(
            user.id, recipient.id, bank_org.id if bank_org else None, data.shared_fields, now
        )
        consent = ConsentShare(
            owner_id=user.id,
            recipient_id=recipient.id,
            bank_org_id=bank_org.id if bank_org else None,
            shared_fields=data.shared_fields,
            expires_at=expires_at,
            audit_hash=audit_hash,
        )
        db.add(consent)
        action = "consent_share"
    await db.flush()
    await log_audit(
        db, user.id, action, "consent",
        {
            "consent_id": consent.id,
            "recipient_id": recipient.id,
            "bank_org_id": bank_org.id if bank_org else None,
            "expires_days": requested_days,
            "audit_hash": consent.audit_hash,
        },
        request.client.host if request.client else None,
    )
    await bump_user_data_version_db(db, user.id)
    return {
        "id": consent.id,
        "status": "ACTIVE",
        "recipient": bank_org.name if bank_org else recipient.full_name,
        "bank_org_id": bank_org.id if bank_org else None,
        "bank_org_name": bank_org.name if bank_org else None,
        "expires_at": expires_at.isoformat(),
        "audit_hash": consent.audit_hash,
        "updated": action == "consent_update",
    }


@router.get("/consent/partners")
async def list_consent_partners(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    await seed_bank_organizations(db)
    orgs = (await db.execute(select(BankOrganization).where(BankOrganization.is_active == True).order_by(BankOrganization.name))).scalars().all()  # noqa: E712
    tax_user = (await db.execute(select(User).where(User.role == UserRole.TAX).limit(1))).scalar_one_or_none()
    partners = [{"type": "bank", **bank_org_out(o)} for o in orgs]
    if tax_user:
        partners.append({
            "type": "tax",
            "id": None,
            "code": "TAX",
            "name": "Chi Cục Thuế",
            "contact_email": tax_user.email,
        })
    return partners


@router.get("/consent/list")
async def list_consents(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(ConsentShare).where(ConsentShare.owner_id == user.id))
    consents = result.scalars().all()
    now = datetime.now(timezone.utc)

    recipient_ids = {c.recipient_id for c in consents}
    recipients_map: dict[int, User] = {}
    if recipient_ids:
        rec_result = await db.execute(select(User).where(User.id.in_(recipient_ids)))
        for u in rec_result.scalars().all():
            recipients_map[u.id] = u

    bank_org_ids = {c.bank_org_id for c in consents if c.bank_org_id}
    bank_orgs_map: dict[int, BankOrganization] = {}
    if bank_org_ids:
        org_result = await db.execute(select(BankOrganization).where(BankOrganization.id.in_(bank_org_ids)))
        for o in org_result.scalars().all():
            bank_orgs_map[o.id] = o

    feedback_map = await _feedback_for_consents(db, [c.id for c in consents])

    out = []
    for c in consents:
        if c.status == ConsentStatus.REVOKED or c.status.value.lower() == "revoked":
            status_str = "REVOKED"
        elif c.expires_at:
            exp_at = c.expires_at.replace(tzinfo=timezone.utc) if c.expires_at.tzinfo is None else c.expires_at
            status_str = "EXPIRED" if exp_at < now else "ACTIVE"
        else:
            status_str = "ACTIVE"

        recipient = recipients_map.get(c.recipient_id)
        bank_org = bank_orgs_map.get(c.bank_org_id) if c.bank_org_id else None
        display_name = bank_org.name if bank_org else (recipient.full_name if recipient else None)
        feedback_items = feedback_map.get(c.id, [])

        out.append({
            "id": c.id,
            "recipient_id": c.recipient_id,
            "recipient_email": recipient.email if recipient else None,
            "recipient_name": display_name,
            "bank_org_id": c.bank_org_id,
            "bank_org_name": bank_org.name if bank_org else None,
            "bank_org_code": bank_org.code if bank_org else None,
            "shared_fields": c.shared_fields,
            "status": status_str,
            "expires_at": c.expires_at.isoformat() if c.expires_at else None,
            "created_at": c.created_at.isoformat(),
            "audit_hash": c.audit_hash or compute_consent_audit_hash(c.owner_id, c.recipient_id, c.bank_org_id, c.shared_fields, c.created_at),
            "feedback_items": feedback_items,
            "feedback_count": len(feedback_items),
        })
    return out


@router.post("/consent/{consent_id}/revoke")
async def revoke_consent(
    consent_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ConsentShare).where(ConsentShare.id == consent_id, ConsentShare.owner_id == user.id)
    )
    consent = result.scalar_one_or_none()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent không tồn tại")

    consent.status = ConsentStatus.REVOKED
    consent.revoked_at = datetime.now(timezone.utc)
    await db.flush()
    await log_audit(
        db, user.id, "consent_revoke", "consent",
        {"consent_id": consent_id, "recipient_id": consent.recipient_id},
        request.client.host if request.client else None,
    )
    await bump_user_data_version_db(db, user.id)
    return {"status": "REVOKED"}


@router.get("/hkd/inbox")
async def hkd_inbox(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DataRequest)
        .where(DataRequest.hkd_user_id == user.id)
        .order_by(DataRequest.created_at.desc())
    )
    rows = list(result.scalars().all())
    consent_ids = {r.consent_id for r in rows if r.consent_id}
    org_ids = {r.bank_org_id for r in rows if r.bank_org_id}
    bank_user_ids = {r.bank_user_id for r in rows if r.bank_user_id}
    consent_map: dict[int, ConsentShare] = {}
    org_map: dict[int, BankOrganization] = {}
    bank_user_map: dict[int, User] = {}
    if consent_ids:
        c_res = await db.execute(select(ConsentShare).where(ConsentShare.id.in_(consent_ids)))
        for c in c_res.scalars().all():
            consent_map[c.id] = c
    if org_ids:
        o_res = await db.execute(select(BankOrganization).where(BankOrganization.id.in_(org_ids)))
        for o in o_res.scalars().all():
            org_map[o.id] = o
    if bank_user_ids:
        b_res = await db.execute(select(User).where(User.id.in_(bank_user_ids)))
        for bu in b_res.scalars().all():
            bank_user_map[bu.id] = bu

    out = []
    for req in rows:
        bank = bank_user_map.get(req.bank_user_id)
        org = org_map.get(req.bank_org_id) if req.bank_org_id else None
        consent = consent_map.get(req.consent_id) if req.consent_id else None
        bank_display = org.name if org else (bank.full_name if bank else None)
        out.append({
            "id": req.id,
            "bank_user_id": req.bank_user_id,
            "bank_org_id": req.bank_org_id,
            "bank_org_name": org.name if org else None,
            "bank_org_code": org.code if org else None,
            "bank_name": bank_display,
            "bank_email": bank.email if bank else None,
            "consent_id": req.consent_id,
            "shared_fields": consent.shared_fields if consent else None,
            "consent_created_at": consent.created_at.isoformat() if consent and consent.created_at else None,
            "request_type": req.request_type,
            "message": req.message,
            "status": req.status,
            "response_message": req.response_message,
            "responded_at": req.responded_at.isoformat() if req.responded_at else None,
            "created_at": req.created_at.isoformat(),
            "is_feedback": req.request_type == "appraisal_feedback" or req.status == "feedback",
        })
    return out


@router.post("/hkd/inbox/{request_id}/respond")
async def hkd_respond_inbox(
    request_id: int,
    data: DataRequestRespond,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DataRequest).where(DataRequest.id == request_id, DataRequest.hkd_user_id == user.id)
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Không tìm thấy yêu cầu")
    if req.request_type == "appraisal_feedback" or req.status == "feedback":
        raise HTTPException(status_code=400, detail="Phản hồi thẩm định từ ngân hàng chỉ để xem, không cần trả lời")

    req.response_message = data.response_message.strip()
    req.responded_at = datetime.now(timezone.utc)
    req.status = "responded"
    await db.flush()
    await log_audit(
        db, user.id, "hkd_inbox_respond", "data_request",
        {"request_id": req.id, "bank_user_id": req.bank_user_id},
    )
    return {"id": req.id, "status": req.status}
