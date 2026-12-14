"""Shared test helpers - không import từ conftest (tránh double-init pytest)."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import BankOrganization, User, UserBankAccess


async def ensure_bank_org(
    db_session: AsyncSession,
    user: User,
    *,
    code: str,
    name: str,
    contact_email: str,
) -> BankOrganization:
    """Gán user BANK vào org - bắt buộc cho require_bank_org_context trong test."""
    result = await db_session.execute(select(BankOrganization).where(BankOrganization.code == code))
    org = result.scalar_one_or_none()
    if not org:
        org = BankOrganization(code=code, name=name, contact_email=contact_email)
        db_session.add(org)
        await db_session.flush()
    link = await db_session.execute(
        select(UserBankAccess).where(
            UserBankAccess.user_id == user.id,
            UserBankAccess.bank_org_id == org.id,
        )
    )
    if not link.scalar_one_or_none():
        db_session.add(UserBankAccess(user_id=user.id, bank_org_id=org.id))
        await db_session.flush()
    return org
