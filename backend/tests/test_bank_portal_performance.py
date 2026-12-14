"""Performance & SQL Statement Counting Test Suite for Bank Portal.

Validates:
1. require_bank_org_context executes exactly 1 DB query (in-memory role match).
2. GET /bank/billing executes <= 2 queries (outerjoin extraction + user).
3. GET /bank/data-requests executes <= 2 queries (outerjoin request + user).
4. GET /bank/profiles/{id} executes <= 5 queries cold, <= 3 queries warm.
5. bump_user_data_version_db invalidates user cache and forces recomputation.
"""

from contextlib import contextmanager
import pytest
from fastapi import Request
from httpx import AsyncClient
from sqlalchemy import event, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.bank_orgs import (
    require_bank_org_context,
)
from tests.helpers import ensure_bank_org
from app.core.cache import (
    bump_user_data_version_db,
    clear_cache,
    get_user_data_version,
    make_user_cache_key,
    cache_get,
    cache_set,
)
from app.core.security import get_current_user
from app.main import app
from app.models import (
    BankExtraction,
    BankOrganization,
    ConsentShare,
    ConsentStatus,
    DataRequest,
    User,
    UserRole,
)


@contextmanager
def capture_queries(session: AsyncSession):
    """Captures all SQL statements executed on the session's engine."""
    queries: list[str] = []
    engine = session.bind
    sync_engine = getattr(engine, "sync_engine", engine)

    def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        stmt_clean = statement.strip().upper()
        if not stmt_clean.startswith(("PRAGMA", "SAVEPOINT", "RELEASE", "ROLLBACK TO")):
            queries.append(statement)

    event.listen(sync_engine, "before_cursor_execute", before_cursor_execute)
    try:
        yield queries
    finally:
        event.remove(sync_engine, "before_cursor_execute", before_cursor_execute)


@pytest.mark.asyncio
async def test_require_bank_org_context_single_query(
    db_session: AsyncSession,
    bank_user: User,
):
    """Xác minh require_bank_org_context thực thi CHÍNH XÁC 1 câu query duy nhất."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )
    scope = {"type": "http", "headers": [(b"x-bank-org-id", str(org.id).encode())]}
    request = Request(scope)

    with capture_queries(db_session) as queries:
        resolved = await require_bank_org_context(request, bank_user, db_session)

    assert resolved.id == org.id
    # Khẳng định chính xác 1 query (list_user_bank_orgs)
    assert len(queries) == 1, f"Expected exactly 1 query, got {len(queries)}: {queries}"


@pytest.mark.asyncio
async def test_bank_billing_query_count(
    db_session: AsyncSession,
    client: AsyncClient,
    bank_user: User,
    bank_token: str,
    hkd_user: User,
):
    """Xác minh GET /bank/billing thực thi <= 2 queries (không tính auth overhead)."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )

    # Thêm 2 extraction records
    e1 = BankExtraction(
        bank_org_id=org.id,
        owner_id=hkd_user.id,
        consent_id=1,
        bank_user_id=bank_user.id,
        fee_vnd=200_000,
        status="completed",
    )
    e2 = BankExtraction(
        bank_org_id=org.id,
        owner_id=hkd_user.id,
        consent_id=2,
        bank_user_id=bank_user.id,
        fee_vnd=200_000,
        status="completed",
    )
    db_session.add_all([e1, e2])
    await db_session.commit()

    # Bỏ qua query auth bằng dependency override để đo lường thuần túy tầng handler
    app.dependency_overrides[get_current_user] = lambda: bank_user
    try:
        with capture_queries(db_session) as queries:
            res = await client.get(
                "/api/v1/bank/billing",
                headers={
                    "Authorization": f"Bearer {bank_token}",
                    "x-bank-org-id": str(org.id),
                },
            )
        assert res.status_code == 200
        data = res.json()
        assert data["used_count"] >= 2
        assert data["total_cost_vnd"] >= 400_000

        # 1 query require_bank_org_context + 1 query _get_bank_extractions_with_owners = 2 queries
        assert len(queries) <= 2, f"Expected <= 2 queries for billing, got {len(queries)}: {queries}"
    finally:
        app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_bank_data_requests_query_count(
    db_session: AsyncSession,
    client: AsyncClient,
    bank_user: User,
    bank_token: str,
    hkd_user: User,
):
    """Xác minh GET /bank/data-requests thực thi <= 2 queries (outerjoin)."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )

    req1 = DataRequest(
        bank_user_id=bank_user.id,
        bank_org_id=org.id,
        consent_id=1,
        hkd_user_id=hkd_user.id,
        request_type="financial_report",
        message="Vui lòng cung cấp BCTC",
    )
    db_session.add(req1)
    await db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: bank_user
    try:
        with capture_queries(db_session) as queries:
            res = await client.get(
                "/api/v1/bank/data-requests",
                headers={
                    "Authorization": f"Bearer {bank_token}",
                    "x-bank-org-id": str(org.id),
                },
            )
        assert res.status_code == 200
        items = res.json()
        assert len(items) >= 1
        assert len(queries) <= 2, f"Expected <= 2 queries for data-requests, got {len(queries)}: {queries}"
    finally:
        app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_bank_profile_detail_query_count_cold_and_warm(
    db_session: AsyncSession,
    client: AsyncClient,
    bank_user: User,
    bank_token: str,
    hkd_user: User,
):
    """Xác minh GET /bank/profiles/{id} cold <= 5 queries, warm <= 3 queries."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )

    consent = ConsentShare(
        owner_id=hkd_user.id,
        recipient_id=bank_user.id,
        bank_org_id=org.id,
        status=ConsentStatus.ACTIVE,
        shared_fields={"passport": True, "financial_health": True, "cash_flow": True},
    )
    db_session.add(consent)
    await db_session.commit()

    clear_cache()
    from app.core.cache import sync_version_from_db
    sync_version_from_db(hkd_user.id, hkd_user.data_version)
    # Risk alerts cached from prior HKD passport/analytics activity
    cache_set(make_user_cache_key(hkd_user.id, "standardized_risk_alerts"), [])
    app.dependency_overrides[get_current_user] = lambda: bank_user
    try:
        # Lần 1: Cache Lạnh (Cold)
        with capture_queries(db_session) as cold_queries:
            res_cold = await client.get(
                f"/api/v1/bank/profiles/{hkd_user.id}",
                headers={
                    "Authorization": f"Bearer {bank_token}",
                    "x-bank-org-id": str(org.id),
                },
            )
        assert res_cold.status_code == 200
        assert len(cold_queries) <= 5, f"Expected <= 5 queries cold, got {len(cold_queries)}: {cold_queries}"

        # Lần 2: Cache Ấm (Warm)
        with capture_queries(db_session) as warm_queries:
            res_warm = await client.get(
                f"/api/v1/bank/profiles/{hkd_user.id}",
                headers={
                    "Authorization": f"Bearer {bank_token}",
                    "x-bank-org-id": str(org.id),
                },
            )
        assert res_warm.status_code == 200
        assert len(warm_queries) <= 3, f"Expected <= 3 queries warm, got {len(warm_queries)}: {warm_queries}"
    finally:
        app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_cache_invalidation_via_bump_user_data_version(
    db_session: AsyncSession,
    hkd_user: User,
):
    """Xác minh bump_user_data_version_db thay đổi data_version và vô hiệu hóa cache."""
    user_id = hkd_user.id
    initial_version = get_user_data_version(user_id)

    key_v1 = make_user_cache_key(user_id, "standardized_risk_alerts")
    cache_set(key_v1, [{"alert": "cached_alert_v1"}])
    assert cache_get(key_v1) is not None

    # Bump version
    new_version = await bump_user_data_version_db(db_session, user_id)
    await db_session.commit()
    assert new_version == initial_version + 1

    # Key mới với version mới chưa có dữ liệu trong cache
    key_v2 = make_user_cache_key(user_id, "standardized_risk_alerts")
    assert key_v1 != key_v2
    assert cache_get(key_v2) is None


@pytest.mark.asyncio
async def test_consent_creation_bumps_data_version_and_evicts_cache(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    hkd_token: str,
    bank_user: User,
):
    """Xác minh khi HKD cấp/sửa consent qua POST /consent/share, data_version được bump và cache bị xóa."""
    org = await ensure_bank_org(
        db_session,
        bank_user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )
    initial_ver = hkd_user.data_version
    # Cache profile out
    cache_key = make_user_cache_key(hkd_user.id, f"bank_profile_out:{org.id}")
    cache_set(cache_key, {"cached": "data"})
    assert cache_get(cache_key) is not None

    res = await client.post(
        "/api/v1/consent/share",
        headers={"Authorization": f"Bearer {hkd_token}"},
        json={
            "bank_org_id": org.id,
            "shared_fields": {"passport": True, "cash_flow": True},
            "expires_days": 30,
        },
    )
    assert res.status_code == 200

    # Kiểm tra version mới trong DB
    await db_session.refresh(hkd_user)
    assert hkd_user.data_version == initial_ver + 1
    # Cache cũ đã bị xóa
    assert cache_get(cache_key) is None

