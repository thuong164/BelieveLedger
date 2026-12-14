"""Bank organization identity - mỗi ngân hàng demo có tài khoản login riêng."""

from __future__ import annotations

from fastapi import HTTPException, Request
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.auth import User, UserBankAccess, UserRole
from app.models.banking import BankOrganization

BANK_ORG_HEADER = "X-Bank-Org-Id"

# Partner catalog - contact_email cho HKD chọn đối tác; portal_email = tài khoản đăng nhập
DEMO_BANK_ORGS: list[dict] = [
    {
        "code": "VIETIN",
        "name": "VietinBank SME",
        "contact_email": "canbotindung@vietinbank.vn",
        "portal_email": "demo-vietin@believeledger.vn",
    },
    {
        "code": "VCB",
        "name": "Vietcombank",
        "contact_email": "sme.appraisal@vietcombank.com.vn",
        "portal_email": "demo-vcb@believeledger.vn",
    },
    {
        "code": "BIDV",
        "name": "BIDV SME Banking",
        "contact_email": "tin-dung-sme@bidv.com.vn",
        "portal_email": "demo-bidv@believeledger.vn",
    },
]

PORTAL_EMAIL_BY_CODE = {item["code"]: item["portal_email"] for item in DEMO_BANK_ORGS}


async def seed_bank_organizations(db: AsyncSession) -> dict[str, int]:
    """Idempotent seed 3 bank orgs + gán mỗi user BANK đúng 1 org."""
    created = 0
    org_by_code: dict[str, BankOrganization] = {}
    for item in DEMO_BANK_ORGS:
        result = await db.execute(select(BankOrganization).where(BankOrganization.code == item["code"]))
        org = result.scalar_one_or_none()
        if not org:
            org = BankOrganization(code=item["code"], name=item["name"], contact_email=item["contact_email"])
            db.add(org)
            await db.flush()
            created += 1
        else:
            org.name = item["name"]
            org.contact_email = item["contact_email"]
        org_by_code[item["code"]] = org

    access_created = 0
    for item in DEMO_BANK_ORGS:
        org = org_by_code[item["code"]]
        portal_email = item["portal_email"]
        user_result = await db.execute(
            select(User).where(User.email == portal_email, User.role == UserRole.BANK)
        )
        user = user_result.scalar_one_or_none()
        if not user:
            continue
        await db.execute(
            delete(UserBankAccess).where(
                UserBankAccess.user_id == user.id,
                UserBankAccess.bank_org_id != org.id,
            )
        )
        link = await db.execute(
            select(UserBankAccess).where(
                UserBankAccess.user_id == user.id,
                UserBankAccess.bank_org_id == org.id,
            )
        )
        if not link.scalar_one_or_none():
            db.add(UserBankAccess(user_id=user.id, bank_org_id=org.id))
            access_created += 1

    if created or access_created:
        await db.flush()
    return {"orgs": len(org_by_code), "created": created, "access_grants": access_created}


async def list_user_bank_orgs(db: AsyncSession, user_id: int) -> list[BankOrganization]:
    result = await db.execute(
        select(BankOrganization)
        .join(UserBankAccess, UserBankAccess.bank_org_id == BankOrganization.id)
        .where(UserBankAccess.user_id == user_id, BankOrganization.is_active == True)  # noqa: E712
        .order_by(BankOrganization.name)
    )
    return list(result.scalars().all())


async def user_has_bank_org_access(db: AsyncSession, user_id: int, bank_org_id: int) -> bool:
    result = await db.execute(
        select(UserBankAccess.id).where(
            UserBankAccess.user_id == user_id,
            UserBankAccess.bank_org_id == bank_org_id,
        )
    )
    return result.scalar_one_or_none() is not None


async def resolve_bank_org(
    db: AsyncSession,
    *,
    bank_org_id: int | None = None,
    contact_email: str | None = None,
    portal_email: str | None = None,
) -> BankOrganization | None:
    if bank_org_id:
        result = await db.execute(select(BankOrganization).where(BankOrganization.id == bank_org_id))
        return result.scalar_one_or_none()
    if portal_email:
        email_lower = portal_email.strip().lower()
        for item in DEMO_BANK_ORGS:
            if item["portal_email"].lower() == email_lower:
                r = await db.execute(select(BankOrganization).where(BankOrganization.code == item["code"]))
                return r.scalar_one_or_none()
    if contact_email:
        email_lower = contact_email.strip().lower()
        result = await db.execute(
            select(BankOrganization).where(BankOrganization.contact_email.ilike(email_lower))
        )
        org = result.scalar_one_or_none()
        if org:
            return org
        keyword_map = {
            "vietin": "VIETIN",
            "vcb": "VCB",
            "vietcombank": "VCB",
            "bidv": "BIDV",
            "demo-vietin": "VIETIN",
            "demo-vcb": "VCB",
            "demo-bidv": "BIDV",
        }
        for kw, code in keyword_map.items():
            if kw in email_lower:
                r2 = await db.execute(select(BankOrganization).where(BankOrganization.code == code))
                return r2.scalar_one_or_none()
    return None


async def portal_user_for_bank_org(db: AsyncSession, bank_org_id: int) -> User | None:
    """User portal đại diện nhận consent - 1 user / 1 org."""
    result = await db.execute(
        select(User)
        .join(UserBankAccess, UserBankAccess.user_id == User.id)
        .where(UserBankAccess.bank_org_id == bank_org_id, User.role == UserRole.BANK)
        .order_by(User.id)
        .limit(1)
    )
    return result.scalar_one_or_none()


async def require_bank_org_context(
    request: Request,
    user: User,
    db: AsyncSession,
) -> BankOrganization:
    orgs = await list_user_bank_orgs(db, user.id)
    if not orgs:
        raise HTTPException(status_code=403, detail="Tài khoản chưa được gán tổ chức ngân hàng")

    raw = request.headers.get(BANK_ORG_HEADER)
    if raw:
        try:
            org_id = int(raw)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="X-Bank-Org-Id không hợp lệ") from exc
        target_org = next((o for o in orgs if o.id == org_id), None)
        if not target_org:
            raise HTTPException(status_code=403, detail="Không có quyền thao tác dưới danh nghĩa ngân hàng này")
        if not target_org.is_active:
            raise HTTPException(status_code=404, detail="Không tìm thấy tổ chức ngân hàng")
        return target_org

    if len(orgs) == 1:
        return orgs[0]
    raise HTTPException(
        status_code=400,
        detail="Tài khoản gắn nhiều ngân hàng - cần header X-Bank-Org-Id.",
    )


def bank_org_out(org: BankOrganization, portal_email: str | None = None) -> dict:
    out = {"id": org.id, "code": org.code, "name": org.name, "contact_email": org.contact_email}
    if portal_email:
        out["portal_email"] = portal_email
    else:
        out["portal_email"] = PORTAL_EMAIL_BY_CODE.get(org.code)
    return out
