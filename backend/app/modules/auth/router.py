from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.security import create_access_token, require_roles
from app.models import User, UserRole
from app.modules.auth.schemas import TokenResponse, UserLogin, UserOut, UserRegister
from app.modules.auth.service import authenticate_user, register_hkd_user

router = APIRouter()


@router.post("/auth/register", response_model=TokenResponse)
async def register(data: UserRegister, request: Request, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email đã được sử dụng")

    # Bảo mật OWASP A01 (Broken Access Control & Privilege Escalation):
    # Đăng ký công khai bị khóa chặt cho vai trò Hộ kinh doanh (hkd).
    # Không cho phép tự gán các quyền đặc quyền admin, bank, tax.
    if data.role != "hkd" and data.role != UserRole.HKD.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Đăng ký công khai chỉ áp dụng cho tài khoản Hộ kinh doanh (hkd). Tài khoản Ngân hàng và Thuế do Quản trị viên cấp.",
        )

    user = await register_hkd_user(db, data)
    await log_audit(db, user.id, "register", "user", {"email": data.email}, request.client.host if request.client else None)

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token,
        user={
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role.value,
            "business_name": user.business_name,
            "tax_code": user.tax_code,
            "industry": user.industry,
            "industry_group": user.industry_group,
            "region": user.region,
        },
    )


@router.post("/auth/login", response_model=TokenResponse)
async def login(data: UserLogin, request: Request, db: AsyncSession = Depends(get_db)):
    user = await authenticate_user(db, data.email, data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng")

    await log_audit(db, user.id, "login", "user", ip=request.client.host if request.client else None)
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token,
        user={
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role.value,
            "business_name": user.business_name,
            "tax_code": user.tax_code,
            "industry": user.industry,
            "industry_group": user.industry_group,
            "region": user.region,
        },
    )


@router.get("/auth/me", response_model=UserOut)
async def me(user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN))):
    return user
