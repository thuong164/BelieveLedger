import copy
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.bank_orgs import (
    bank_org_out,
    list_user_bank_orgs,
    require_bank_org_context,
    seed_bank_organizations,
)
from app.core.cache import _evict_user_keys, cache_get, cache_set, make_user_cache_key, sync_version_from_db
from app.core.database import get_db
from app.core.security import require_roles
from app.models import (
    BankExtraction,
    BankOrganization,
    BankProfileReview,
    ConsentShare,
    ConsentStatus,
    CreditPassport,
    DataRequest,
    Transaction,
    User,
    UserRole,
)
from app.modules.analytics.service import (
    compute_financial_health,
    compute_stress_test,
    compute_trust_score,
    forecast_cash_flow,
    get_cash_flow_summary,
)
from app.modules.consent.schemas import DataRequestCreate
from app.modules.consent.service import (
    _feedback_for_consents,
    _filter_export_by_consent,
    _filter_passport_by_consent,
    _get_active_consent,
)
from app.modules.credit.schemas import (
    BankAppraisalFeedbackCreate,
    BankExtractionCreate,
    BankProfileReviewUpdate,
)
from app.modules.credit.service import (
    compute_fcfds_repayment_capacity,
    compute_standardized_risk_alerts,
    enrich_passport_from_db,
    generate_passport,
    parse_economic_region,
)
from app.modules.transactions.service import _tx_out

router = APIRouter(tags=["credit"])


def _stored_passport_payload(passport: CreditPassport) -> dict:
    """Fast list-view projection; full detail recalculates from transactions."""
    return {
        "id": passport.id,
        "passport_code": passport.passport_code,
        "financial_health_score": passport.financial_health_score,
        "trust_score": passport.trust_score,
        "repayment_capacity": passport.repayment_capacity,
        "safe_credit_limit": passport.safe_credit_limit,
        "risk_indicators": passport.risk_indicators or {},
        "cash_flow_summary": passport.cash_flow_summary or {},
        "tax_readiness_score": passport.tax_readiness_score,
        "created_at": passport.created_at.isoformat() if passport.created_at else None,
        "generated_at": passport.created_at.isoformat() if passport.created_at else None,
    }


def _stored_risk_alerts(passport: CreditPassport | None) -> list[dict]:
    if passport is None:
        return []
    indicators = passport.risk_indicators or {}
    definitions = {
        "high_expense_ratio": ("AR-03", "medium", "Tỷ lệ chi phí cao"),
        "negative_cash_flow": ("AR-01", "high", "Dòng tiền thuần âm"),
        "low_trust": ("AR-05", "high", "Độ tin cậy dữ liệu thấp"),
        "anomalies": ("AR-06", "high", "Có giao dịch bất thường"),
    }
    return [
        {"alert_type": key, "severity": severity, "reason_code": code, "title": title, "source": "passport_snapshot"}
        for key, (code, severity, title) in definitions.items() if indicators.get(key)
    ]


async def _bank_profile_out(db: AsyncSession, bank_org: BankOrganization, owner_id: int) -> dict:
    """Return a single, consent-scoped profile; every Bank screen uses this source."""
    cache_key = make_user_cache_key(owner_id, f"bank_profile_out:{bank_org.id}")
    cached = cache_get(cache_key)
    if cached is not None:
        return copy.deepcopy(cached)

    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(ConsentShare, User)
        .join(User, User.id == ConsentShare.owner_id)
        .where(
            ConsentShare.owner_id == owner_id,
            ConsentShare.bank_org_id == bank_org.id,
            ConsentShare.status == ConsentStatus.ACTIVE,
            (ConsentShare.expires_at.is_(None)) | (ConsentShare.expires_at > now),
        )
        .order_by(ConsentShare.created_at.desc())
        .limit(1)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Hồ sơ không được chia sẻ hoặc consent đã hết hiệu lực")
    consent, owner = row
    sync_version_from_db(owner.id, owner.data_version)

    passport = (await db.execute(
        select(CreditPassport).where(CreditPassport.owner_id == owner_id).order_by(CreditPassport.created_at.desc()).limit(1)
    )).scalar_one_or_none()
    enriched_passport = await enrich_passport_from_db(db, passport, owner_obj=owner) if passport else None
    if enriched_passport:
        enriched_passport = _filter_passport_by_consent(enriched_passport, consent.shared_fields)
    review = (await db.execute(select(BankProfileReview).where(
        BankProfileReview.bank_org_id == bank_org.id, BankProfileReview.owner_id == owner_id
    ))).scalar_one_or_none()
    feedback_map = await _feedback_for_consents(db, [consent.id], bank_org=bank_org)
    risk_alerts = await compute_standardized_risk_alerts(db, owner_id, user_obj=owner)
    out = {
        "consent_id": consent.id,
        "consent_created_at": consent.created_at.isoformat() if consent.created_at else None,
        "consent_expires_at": consent.expires_at.isoformat() if consent.expires_at else None,
        "bank_org_id": bank_org.id,
        "bank_org_name": bank_org.name,
        "owner": {"id": owner.id, "name": owner.full_name, "business": owner.business_name, "tax_code": owner.tax_code, "industry": owner.industry, "region": owner.region},
        "shared_fields": consent.shared_fields,
        "passport": enriched_passport,
        "risk_alerts": risk_alerts,
        "feedback_items": feedback_map.get(consent.id, []),
        "feedback_count": len(feedback_map.get(consent.id, [])),
        "review": {
            "marked_missing_documents": bool(review and review.marked_missing_documents),
            "note": review.note if review else None,
            "approved_by_1": review.approved_by_1 if review else None,
            "approved_by_2": review.approved_by_2 if review else None,
        },
        "sharing_status": consent.status.value,
    }
    cache_key = make_user_cache_key(owner_id, f"bank_profile_out:{bank_org.id}")
    cache_set(cache_key, out, ttl_seconds=300)
    return out


# ── Credit Passport ───────────────────────────────────────────────────────────

@router.post("/passport/generate")
async def create_passport(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    passport = await generate_passport(db, user)
    return await enrich_passport_from_db(db, passport)


@router.get("/passport/latest")
async def latest_passport(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(CreditPassport)
        .where(CreditPassport.owner_id == user.id)
        .order_by(CreditPassport.created_at.desc())
        .limit(1)
    )
    passport = result.scalar_one_or_none()
    if not passport:
        return None
    return await enrich_passport_from_db(db, passport)


@router.get("/passport/stress-test")
async def passport_stress_test(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    """Mô phỏng Stress test dòng tiền với các kịch bản sụt giảm doanh thu."""
    return await compute_stress_test(db, user.id)


@router.get("/passport/repayment-estimate")
async def repayment_estimate(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    cache_key = make_user_cache_key(user.id, "repayment_estimate")
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    summary = await get_cash_flow_summary(db, user.id, days=None)
    region_idx = parse_economic_region(user.region)
    monthly = summary.get("monthly_breakdown", {})
    months_count = max(len(monthly), 1)

    cv_rev = 0.0
    if months_count >= 2:
        rev_vals = [m["revenue"] for m in monthly.values()]
        mean_r = sum(rev_vals) / months_count
        if mean_r > 0:
            var_r = sum((v - mean_r) ** 2 for v in rev_vals) / months_count
            cv_rev = (var_r ** 0.5) / mean_r

    fcfds_res = compute_fcfds_repayment_capacity(
        revenue=summary["total_revenue"],
        expense=summary["total_expense"],
        months_count=months_count,
        cv_revenue=cv_rev,
        region=region_idx,
    )

    result = {
        "monthly_repayment_capacity": fcfds_res["repayment_capacity"],
        "safe_credit_limit_12m": fcfds_res["safe_credit_limit"],
        "fcfds": fcfds_res["fcfds"],
        "net_cash_flow_monthly": fcfds_res["net_cash_flow_monthly"],
        "family_living_allowance": fcfds_res["family_living_allowance"],
        "economic_region": fcfds_res["economic_region"],
        "seasonal_haircut": fcfds_res["seasonal_haircut"],
        "circuit_breaker_triggered": fcfds_res["circuit_breaker_triggered"],
        "circuit_breaker_reason": fcfds_res["circuit_breaker_reason"],
        "based_on_revenue": summary["total_revenue"],
    }
    cache_set(cache_key, result, ttl_seconds=300)
    return result


# ── Bank Operations ───────────────────────────────────────────────────────────

@router.get("/bank/organizations")
async def bank_list_organizations(
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    await seed_bank_organizations(db)
    orgs = await list_user_bank_orgs(db, user.id)
    return [bank_org_out(o) for o in orgs]


@router.get("/bank/profiles")
async def bank_profiles(
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(ConsentShare).where(
            ConsentShare.bank_org_id == bank_org.id,
            ConsentShare.status == ConsentStatus.ACTIVE,
            (ConsentShare.expires_at.is_(None)) | (ConsentShare.expires_at > now),
        )
    )
    consents = result.scalars().all()
    latest_by_owner: dict[int, ConsentShare] = {}
    for c in consents:
        prev = latest_by_owner.get(c.owner_id)
        if prev is None or (c.created_at or now) > (prev.created_at or now):
            latest_by_owner[c.owner_id] = c
    consents = list(latest_by_owner.values())

    owner_ids = {c.owner_id for c in consents}
    if not owner_ids:
        return []
    owners = {owner.id: owner for owner in (await db.execute(select(User).where(User.id.in_(owner_ids)))).scalars().all()}
    passports: dict[int, CreditPassport] = {}
    for passport in (await db.execute(select(CreditPassport).where(CreditPassport.owner_id.in_(owner_ids)).order_by(CreditPassport.created_at.desc()))).scalars().all():
        passports.setdefault(passport.owner_id, passport)
    reviews = {review.owner_id: review for review in (await db.execute(select(BankProfileReview).where(BankProfileReview.bank_org_id == bank_org.id, BankProfileReview.owner_id.in_(owner_ids)))).scalars().all()}
    feedback_map = await _feedback_for_consents(db, [consent.id for consent in consents])
    profiles = []
    for consent in consents:
        owner = owners.get(consent.owner_id)
        if owner is None:
            continue
        passport = passports.get(consent.owner_id)
        passport_out = _filter_passport_by_consent(_stored_passport_payload(passport), consent.shared_fields) if passport else None
        review = reviews.get(consent.owner_id)
        feedback = feedback_map.get(consent.id, [])
        profiles.append({
            "consent_id": consent.id,
            "consent_created_at": consent.created_at.isoformat() if consent.created_at else None,
            "consent_expires_at": consent.expires_at.isoformat() if consent.expires_at else None,
            "bank_org_id": bank_org.id,
            "bank_org_name": bank_org.name,
            "owner": {"id": owner.id, "name": owner.full_name, "business": owner.business_name, "tax_code": owner.tax_code, "industry": owner.industry, "region": owner.region},
            "shared_fields": consent.shared_fields,
            "passport": passport_out,
            "risk_alerts": _stored_risk_alerts(passport),
            "feedback_items": feedback,
            "feedback_count": len(feedback),
            "review": {
                "marked_missing_documents": bool(review and review.marked_missing_documents),
                "note": review.note if review else None,
                "approved_by_1": review.approved_by_1 if review else None,
                "approved_by_2": review.approved_by_2 if review else None,
            },
            "sharing_status": consent.status.value,
        })
    return profiles


@router.get("/bank/profiles/{owner_id}")
async def bank_profile_detail(owner_id: int, request: Request, user: User = Depends(require_roles(UserRole.BANK)), db: AsyncSession = Depends(get_db)):
    bank_org = await require_bank_org_context(request, user, db)
    return await _bank_profile_out(db, bank_org, owner_id)


@router.patch("/bank/profiles/{owner_id}/review")
async def update_bank_profile_review(owner_id: int, data: BankProfileReviewUpdate, request: Request, user: User = Depends(require_roles(UserRole.BANK)), db: AsyncSession = Depends(get_db)):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=owner_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực cho hồ sơ này")
    review = (await db.execute(
        select(BankProfileReview)
        .where(BankProfileReview.bank_org_id == bank_org.id, BankProfileReview.owner_id == owner_id)
        .with_for_update()
    )).scalar_one_or_none()
    if review is None:
        review = BankProfileReview(bank_org_id=bank_org.id, owner_id=owner_id, updated_by_user_id=user.id)
        db.add(review)
    if data.marked_missing_documents is not None:
        review.marked_missing_documents = data.marked_missing_documents
    if data.note is not None:
        review.note = data.note.strip() if data.note else None
    if data.approve is not None:
        if data.approve is True:
            if review.marked_missing_documents:
                raise HTTPException(status_code=409, detail="Không thể phê duyệt hồ sơ đang gắn nhãn thiếu chứng từ")
            if review.approved_by_1 is None:
                review.approved_by_1 = user.id
            elif review.approved_by_2 is None:
                if user.id == review.approved_by_1:
                    raise HTTPException(status_code=409, detail="Không thể tự phê duyệt kép - cần cán bộ khác")
                review.approved_by_2 = user.id
            else:
                raise HTTPException(status_code=409, detail="Hồ sơ đã được phê duyệt đầy đủ")
        else:
            review.approved_by_1 = None
            review.approved_by_2 = None
    review.updated_by_user_id = user.id
    await db.flush()
    _evict_user_keys(owner_id)
    return {
        "owner_id": owner_id,
        "marked_missing_documents": review.marked_missing_documents,
        "note": review.note,
        "approved_by_1": review.approved_by_1,
        "approved_by_2": review.approved_by_2,
    }


@router.get("/bank/passport/{owner_id}")
async def bank_view_passport(
    owner_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=owner_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực để xem hồ sơ")

    result = await db.execute(
        select(CreditPassport)
        .where(CreditPassport.owner_id == owner_id)
        .order_by(CreditPassport.created_at.desc())
        .limit(1)
    )
    passport = result.scalar_one_or_none()
    if not passport:
        raise HTTPException(status_code=404, detail="Chưa có passport")

    enriched = await enrich_passport_from_db(db, passport)
    return _filter_passport_by_consent(enriched, consent.shared_fields)


@router.post("/bank/data-request")
async def bank_request_data(
    data: DataRequestCreate,
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=data.hkd_user_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực với hộ kinh doanh này")

    dup_result = await db.execute(
        select(DataRequest).where(
            DataRequest.bank_org_id == bank_org.id,
            DataRequest.hkd_user_id == data.hkd_user_id,
            DataRequest.request_type == data.request_type,
            DataRequest.status == "pending",
            DataRequest.message == data.message.strip(),
        )
    )
    existing = dup_result.scalar_one_or_none()
    if existing:
        return {"id": existing.id, "status": existing.status, "duplicate": True}

    req = DataRequest(
        bank_user_id=user.id,
        bank_org_id=bank_org.id,
        consent_id=consent.id,
        hkd_user_id=data.hkd_user_id,
        request_type=data.request_type,
        message=data.message.strip(),
    )
    db.add(req)
    await db.flush()
    await log_audit(
        db, user.id, "bank_data_request", "data_request",
        {"request_id": req.id, "hkd_user_id": data.hkd_user_id, "request_type": data.request_type},
    )
    return {"id": req.id, "status": req.status, "duplicate": False}


@router.post("/bank/appraisal-feedback")
async def bank_appraisal_feedback(
    data: BankAppraisalFeedbackCreate,
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    """Ngân hàng gửi phản hồi thẩm định sau khi review hồ sơ consent."""
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(
        db,
        owner_id=data.hkd_user_id,
        bank_org_id=bank_org.id,
        consent_id=data.consent_id,
    )
    if not consent or consent.id != data.consent_id:
        raise HTTPException(status_code=403, detail="Consent không hợp lệ hoặc không thuộc ngân hàng hiện tại")

    subject = (data.subject or "Phản hồi thẩm định tín dụng").strip()
    message_body = data.message.strip()
    message = f"[{subject}] {message_body}"

    dup_result = await db.execute(
        select(DataRequest).where(
            DataRequest.bank_org_id == bank_org.id,
            DataRequest.consent_id == consent.id,
            DataRequest.request_type == "appraisal_feedback",
            DataRequest.message == message,
        ).order_by(DataRequest.created_at.desc()).limit(1)
    )
    existing = dup_result.scalar_one_or_none()
    if existing:
        return {"id": existing.id, "status": existing.status, "duplicate": True}

    req = DataRequest(
        bank_user_id=user.id,
        bank_org_id=bank_org.id,
        consent_id=consent.id,
        hkd_user_id=data.hkd_user_id,
        request_type="appraisal_feedback",
        message=message,
        status="feedback",
    )
    db.add(req)
    await db.flush()
    await log_audit(
        db, user.id, "bank_appraisal_feedback", "data_request",
        {
            "request_id": req.id,
            "hkd_user_id": data.hkd_user_id,
            "bank_org_id": bank_org.id,
            "consent_id": consent.id,
        },
    )
    return {
        "id": req.id,
        "status": req.status,
        "duplicate": False,
        "bank_org_name": bank_org.name,
        "consent_id": consent.id,
        "message": message,
        "created_at": req.created_at.isoformat(),
    }


@router.get("/bank/data-requests")
async def bank_list_data_requests(
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    result = await db.execute(
        select(DataRequest, User.full_name, User.business_name)
        .outerjoin(User, User.id == DataRequest.hkd_user_id)
        .where(DataRequest.bank_org_id == bank_org.id)
        .order_by(DataRequest.created_at.desc())
    )
    rows = result.all()

    out = []
    for req, full_name, business_name in rows:
        out.append({
            "id": req.id,
            "hkd_user_id": req.hkd_user_id,
            "hkd_name": full_name if full_name else f"HKD #{req.hkd_user_id}",
            "hkd_business": business_name,
            "request_type": req.request_type,
            "message": req.message,
            "status": req.status,
            "response_message": req.response_message,
            "responded_at": req.responded_at.isoformat() if req.responded_at else None,
            "created_at": req.created_at.isoformat(),
        })
    return out


async def _get_bank_extractions_with_owners(db: AsyncSession, bank_org_id: int):
    result = await db.execute(
        select(BankExtraction, User.full_name, User.business_name)
        .outerjoin(User, User.id == BankExtraction.owner_id)
        .where(BankExtraction.bank_org_id == bank_org_id)
        .order_by(BankExtraction.created_at.desc())
    )
    return result.all()


@router.get("/bank/extractions")
async def bank_list_extractions(request: Request, user: User = Depends(require_roles(UserRole.BANK)), db: AsyncSession = Depends(get_db)):
    bank_org = await require_bank_org_context(request, user, db)
    rows = await _get_bank_extractions_with_owners(db, bank_org.id)
    return [
        {
            "id": row[0].id,
            "owner_id": row[0].owner_id,
            "owner_name": row[1] if row[1] else str(row[0].owner_id),
            "owner_business": row[2],
            "consent_id": row[0].consent_id,
            "fee_vnd": row[0].fee_vnd,
            "status": row[0].status,
            "created_at": row[0].created_at.isoformat(),
        }
        for row in rows
    ]


@router.post("/bank/extractions")
async def create_bank_extraction(data: BankExtractionCreate, request: Request, user: User = Depends(require_roles(UserRole.BANK)), db: AsyncSession = Depends(get_db)):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=data.owner_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực cho hồ sơ này")
    existing = (await db.execute(select(BankExtraction).where(BankExtraction.bank_org_id == bank_org.id, BankExtraction.consent_id == consent.id))).scalar_one_or_none()
    if existing:
        return {"id": existing.id, "owner_id": existing.owner_id, "consent_id": existing.consent_id, "fee_vnd": existing.fee_vnd, "status": existing.status, "created_at": existing.created_at.isoformat(), "duplicate": True}
    if data.idempotency_key:
        keyed = (await db.execute(select(BankExtraction).where(BankExtraction.bank_org_id == bank_org.id, BankExtraction.idempotency_key == data.idempotency_key))).scalar_one_or_none()
        if keyed:
            return {"id": keyed.id, "owner_id": keyed.owner_id, "consent_id": keyed.consent_id, "fee_vnd": keyed.fee_vnd, "status": keyed.status, "created_at": keyed.created_at.isoformat(), "duplicate": True}
    extraction = BankExtraction(bank_org_id=bank_org.id, owner_id=data.owner_id, consent_id=consent.id, bank_user_id=user.id, fee_vnd=200_000, status="completed", idempotency_key=data.idempotency_key)
    try:
        async with db.begin_nested():
            db.add(extraction)
            await db.flush()
    except IntegrityError:
        existing = (await db.execute(select(BankExtraction).where(BankExtraction.bank_org_id == bank_org.id, BankExtraction.consent_id == consent.id))).scalar_one_or_none()
        if existing is None and data.idempotency_key:
            existing = (await db.execute(select(BankExtraction).where(BankExtraction.bank_org_id == bank_org.id, BankExtraction.idempotency_key == data.idempotency_key))).scalar_one_or_none()
        if existing:
            return {"id": existing.id, "owner_id": existing.owner_id, "consent_id": existing.consent_id, "fee_vnd": existing.fee_vnd, "status": existing.status, "created_at": existing.created_at.isoformat(), "duplicate": True}
        raise
    await log_audit(db, user.id, "bank_profile_extract", "bank_extraction", {"extraction_id": extraction.id, "owner_id": data.owner_id, "fee_vnd": extraction.fee_vnd})
    return {"id": extraction.id, "owner_id": extraction.owner_id, "consent_id": extraction.consent_id, "fee_vnd": extraction.fee_vnd, "status": extraction.status, "created_at": extraction.created_at.isoformat(), "duplicate": False}


@router.get("/bank/billing")
async def bank_billing(request: Request, user: User = Depends(require_roles(UserRole.BANK)), db: AsyncSession = Depends(get_db)):
    bank_org = await require_bank_org_context(request, user, db)
    rows = await _get_bank_extractions_with_owners(db, bank_org.id)
    total = sum(row[0].fee_vnd for row in rows if row[0].status == "completed")
    by_month: dict[str, dict] = {}
    for row in rows:
        month = row[0].created_at.strftime("%Y-%m")
        bucket = by_month.setdefault(month, {"month": month, "uses": 0, "cost_vnd": 0})
        bucket["uses"] += 1
        bucket["cost_vnd"] += row[0].fee_vnd
    history = [
        {
            "id": row[0].id,
            "owner_id": row[0].owner_id,
            "owner_name": row[1] if row[1] else str(row[0].owner_id),
            "owner_business": row[2],
            "consent_id": row[0].consent_id,
            "fee_vnd": row[0].fee_vnd,
            "status": row[0].status,
            "created_at": row[0].created_at.isoformat(),
        }
        for row in rows
    ]
    return {
        "unit_price_vnd": 200_000,
        "used_count": len(rows),
        "total_cost_vnd": total,
        "breakdown": list(by_month.values()),
        "history": history,
    }


@router.get("/bank/anomalies/{owner_id}")
async def bank_anomalies(
    owner_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=owner_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực")

    all_alerts = await compute_standardized_risk_alerts(db, owner_id)
    anomaly_alerts = [a for a in all_alerts if a["alert_type"] in ("transaction_anomaly", "anomaly_detected")]
    tx_anomalies = await db.execute(
        select(Transaction).where(
            Transaction.owner_id == owner_id,
            Transaction.is_anomaly == True,  # noqa: E712
        ).order_by(Transaction.transaction_date.desc())
    )
    return {
        "owner_id": owner_id,
        "summary_alerts": anomaly_alerts,
        "transactions": [_tx_out(t) for t in tx_anomalies.scalars().all()],
    }


@router.get("/bank/export/{owner_id}")
async def bank_export_profile(
    owner_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.BANK)),
    db: AsyncSession = Depends(get_db),
):
    bank_org = await require_bank_org_context(request, user, db)
    consent = await _get_active_consent(db, owner_id=owner_id, bank_org_id=bank_org.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực")

    owner_result = await db.execute(select(User).where(User.id == owner_id))
    owner = owner_result.scalar_one()
    sync_version_from_db(owner.id, owner.data_version)
    health = await compute_financial_health(db, owner_id, days=None)
    trust = await compute_trust_score(db, owner_id)
    cash_flow = await get_cash_flow_summary(db, owner_id, days=None)
    forecast = await forecast_cash_flow(db, owner_id, 30) if consent.shared_fields.get("cash_flow") else None
    stress_test = None
    if consent.shared_fields.get("passport") or consent.shared_fields.get("cash_flow"):
        stress_test = await compute_stress_test(db, owner_id)

    raw_export = {
        "business": owner.business_name or owner.full_name,
        "tax_code": owner.tax_code,
        "financial_health": health,
        "trust": trust,
        "cash_flow": cash_flow,
        "forecast": forecast,
        "stress_test": stress_test,
        "exported_at": datetime.now(timezone.utc).isoformat(),
    }
    return _filter_export_by_consent(raw_export, consent.shared_fields)
