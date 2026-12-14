"""Domain Test Suite: Bank Organizations Identity, Multi-Org Headers & Feedback Workflows."""

from datetime import datetime, timezone
import pytest
from fastapi import HTTPException, Request
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.core.bank_orgs import (
    bank_org_out,
    list_user_bank_orgs,
    portal_user_for_bank_org,
    require_bank_org_context,
    resolve_bank_org,
    seed_bank_organizations,
    user_has_bank_org_access,
)
from app.models import DataSource, Transaction, TransactionCategory, User, UserRole
from tests.helpers import ensure_bank_org


@pytest.mark.asyncio
async def test_seed_and_resolve_bank_org(db_session: AsyncSession, bank_user: User):
    """Kiểm tra khởi tạo và tra cứu thông tin tổ chức ngân hàng."""
    stats = await seed_bank_organizations(db_session)
    assert stats["orgs"] == 3

    org = await resolve_bank_org(db_session, contact_email=bank_user.email)
    assert org is not None
    assert org.code == "VIETIN"

    by_id = await resolve_bank_org(db_session, bank_org_id=org.id)
    assert by_id is not None
    assert by_id.id == org.id

    orgs = await list_user_bank_orgs(db_session, bank_user.id)
    assert len(orgs) == 1
    assert orgs[0].code == "VIETIN"

    assert await user_has_bank_org_access(db_session, bank_user.id, org.id) is True
    assert await user_has_bank_org_access(db_session, bank_user.id, 99999) is False

    out = bank_org_out(org)
    assert out["code"] == "VIETIN"
    assert "portal_email" in out


@pytest.mark.asyncio
async def test_require_bank_org_context_headers(db_session: AsyncSession, bank_user: User):
    """Kiểm tra phân giải ngữ cảnh tổ chức ngân hàng qua x-bank-org-id header."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )
    scope = {"type": "http", "headers": [(b"x-bank-org-id", str(org.id).encode())]}
    request = Request(scope)
    resolved = await require_bank_org_context(request, bank_user, db_session)
    assert resolved.id == org.id

    # Header không phải số nguyên -> 400
    scope_bad = {"type": "http", "headers": [(b"x-bank-org-id", b"invalid_number")]}
    with pytest.raises(HTTPException) as exc:
        await require_bank_org_context(Request(scope_bad), bank_user, db_session)
    assert exc.value.status_code == 400


@pytest.mark.asyncio
async def test_bank_organizations_api(client: AsyncClient, bank_token: str):
    """Kiểm tra endpoint GET /api/v1/bank/organizations."""
    res = await client.get("/api/v1/bank/organizations", headers={"Authorization": f"Bearer {bank_token}"})
    assert res.status_code == 200
    orgs = res.json()
    assert len(orgs) >= 1
    assert any(o["code"] == "VIETIN" for o in orgs)


@pytest.mark.asyncio
async def test_appraisal_feedback_and_hkd_inbox(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    bank_user: User,
    hkd_token: str,
    bank_token: str,
):
    """Luồng phản hồi thẩm định: Cán bộ ngân hàng gửi yêu cầu hồ sơ -> HKD nhận trong hòm thư -> HKD phản hồi."""
    share = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True},
            "expires_days": 30,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share.status_code == 200
    consent_id = share.json()["id"]

    await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})

    # Cán bộ ngân hàng gửi phản hồi thẩm định
    fb = await client.post(
        "/api/v1/bank/appraisal-feedback",
        json={
            "hkd_user_id": hkd_user.id,
            "consent_id": consent_id,
            "message": "Cần bổ sung chứng từ hóa đơn quý gần nhất.",
            "subject": "Phản hồi thẩm định hạn mức",
        },
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert fb.status_code == 200

    # Cán bộ gửi data request
    req = await client.post(
        "/api/v1/bank/data-request",
        json={
            "hkd_user_id": hkd_user.id,
            "request_type": "invoice",
            "message": "Gửi hóa đơn GTGT tháng 8",
        },
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert req.status_code == 200
    request_id = req.json()["id"]

    # HKD đọc inbox
    inbox = await client.get("/api/v1/hkd/inbox", headers={"Authorization": f"Bearer {hkd_token}"})
    assert inbox.status_code == 200
    messages = inbox.json()
    assert len(messages) >= 2

    # HKD phản hồi lại
    respond = await client.post(
        f"/api/v1/hkd/inbox/{request_id}/respond",
        json={"response_message": "Đã tải lên tệp hóa đơn XML."},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert respond.status_code == 200


@pytest.mark.asyncio
async def test_bank_anomalies_with_consent(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    bank_user: User,
    hkd_token: str,
    bank_token: str,
):
    """Ngân hàng truy vấn giao dịch bất thường khi đã có consent."""
    await client.post(
        "/api/v1/consent/share",
        json={"recipient_email": bank_user.email, "shared_fields": {"passport": True}},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=datetime.now(timezone.utc),
            amount=900_000_000,
            description="Giao dịch lớn bất thường",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            auto_classified=True,
            trust_score=0.4,
            is_anomaly=True,
        )
    )
    await db_session.commit()

    res = await client.get(
        f"/api/v1/bank/anomalies/{hkd_user.id}",
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["owner_id"] == hkd_user.id
    assert isinstance(body["summary_alerts"], list)
    assert isinstance(body["transactions"], list)


@pytest.mark.asyncio
async def test_bank_profile_review_4eyes_workflow(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    bank_user: User,
    hkd_token: str,
    bank_token: str,
):
    """Quy trình kiểm soát kép (4-Eyes Workflow) trong phê duyệt hồ sơ ngân hàng."""
    from app.core.security import create_access_token

    share_res = await client.post(
        "/api/v1/consent/share",
        json={"recipient_email": bank_user.email, "shared_fields": {"passport": True}},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_res.status_code == 200

    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank",
        contact_email=bank_user.email,
    )

    second_bank_user = User(
        email="bank2@vietinbank.vn",
        hashed_password=hash_password("BankPass123!"),
        full_name="Nguyễn Văn B (Cán bộ 2)",
        role=UserRole.BANK,
    )
    db_session.add(second_bank_user)
    await db_session.flush()
    await ensure_bank_org(
        db_session,
        second_bank_user,
        code="VIETIN",
        name="VietinBank",
        contact_email=bank_user.email,
    )
    await db_session.commit()

    second_token = create_access_token(data={"sub": str(second_bank_user.id), "role": second_bank_user.role.value})

    # 1. Cán bộ 1 phê duyệt lần 1
    res1 = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": True, "note": "Hồ sơ hợp lệ, đề xuất duyệt"},
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["approved_by_1"] == bank_user.id
    assert data1["approved_by_2"] is None

    # 2. Cán bộ 1 tự phê duyệt lần 2 -> 409
    res_self = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": True},
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res_self.status_code == 409
    assert "Không thể tự phê duyệt kép" in res_self.json()["detail"]

    # 3. Cán bộ 2 phê duyệt lần 2 -> thành công
    res2 = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": True},
        headers={"Authorization": f"Bearer {second_token}"},
    )
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["approved_by_1"] == bank_user.id
    assert data2["approved_by_2"] == second_bank_user.id

    # 4. Đã đủ 2 phê duyệt -> thử duyệt tiếp -> 409
    res_extra = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": True},
        headers={"Authorization": f"Bearer {second_token}"},
    )
    assert res_extra.status_code == 409
    assert "Hồ sơ đã được phê duyệt đầy đủ" in res_extra.json()["detail"]

    # 5. Từ chối / reset phê duyệt
    res_reset = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": False},
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res_reset.status_code == 200
    data_reset = res_reset.json()
    assert data_reset["approved_by_1"] is None
    assert data_reset["approved_by_2"] is None

    # 6. Chặn approve khi hồ sơ đang gắn nhãn thiếu chứng từ
    await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"marked_missing_documents": True},
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    res_blocked = await client.patch(
        f"/api/v1/bank/profiles/{hkd_user.id}/review",
        json={"approve": True},
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res_blocked.status_code == 409
    assert "Không thể phê duyệt hồ sơ đang gắn nhãn thiếu chứng từ" in res_blocked.json()["detail"]

    # 7. CheckConstraint chặn approved_by_1 == approved_by_2 ở tầng DB
    from sqlalchemy.exc import IntegrityError
    from app.models import BankProfileReview
    review_bad = BankProfileReview(
        bank_org_id=org.id,
        owner_id=hkd_user.id + 9999,
        approved_by_1=bank_user.id,
        approved_by_2=bank_user.id,
    )
    db_session.add(review_bad)
    with pytest.raises(IntegrityError):
        await db_session.flush()
    await db_session.rollback()
