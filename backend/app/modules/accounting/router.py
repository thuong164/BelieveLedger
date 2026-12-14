from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_roles
from app.models import User, UserRole
from app.modules.accounting.service import generate_s1a_report, generate_s2a_report
from app.modules.analytics.service import current_quarter_period

router = APIRouter()


@router.get("/s1a/export")
async def export_s1a(
    period: str | None = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.TAX)),
    db: AsyncSession = Depends(get_db),
):
    target = user
    report_period = period or current_quarter_period()
    try:
        return await generate_s1a_report(db, target, report_period)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/s2a/export")
async def export_s2a(
    period: str | None = None,
    industry_group: str | None = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.TAX)),
    db: AsyncSession = Depends(get_db),
):
    report_period = period or current_quarter_period()
    try:
        return await generate_s2a_report(db, user, report_period, industry_group=industry_group)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
