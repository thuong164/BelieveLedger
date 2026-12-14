import asyncio
from datetime import datetime, timezone
from typing import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.security import create_access_token, hash_password
from app.core.database import Base, get_db
from app.main import app
from app.models import User, UserRole
from tests.helpers import ensure_bank_org

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)


@pytest.fixture(scope="session", autouse=True)
def _dispose_test_engine_after_session():
    """Đóng engine test sau session - BẮT BUỘC.

    aiosqlite mở 1 worker thread NON-DAEMON (chạy run_forever()) cho mỗi
    connection. Nếu engine không được dispose, pool giữ connection mở →
    thread sống mãi → pytest in "31 passed" xong VẪN KHÔNG EXIT (interpreter
    chờ thread ở threading._shutdown). Đây là lý do pytest "treo" sau pass.
    """
    yield
    asyncio.run(test_engine.dispose())


@pytest.fixture(autouse=True)
async def setup_test_db():
    from app.core.cache import clear_cache
    clear_cache()
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    clear_cache()


async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
    async with TestSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise



app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    async with TestSessionLocal() as session:
        yield session


@pytest.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


@pytest.fixture
async def hkd_user(db_session: AsyncSession) -> User:
    user = User(
        email="hkd_test@believeledger.vn",
        hashed_password=hash_password("password123"),
        full_name="Hộ Kinh Doanh An Phát",
        role=UserRole.HKD,
        business_name="Cửa hàng An Phát",
        tax_code="0312345678",
        industry="Bán lẻ",
        region="TP. Hồ Chí Minh",
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
def hkd_token(hkd_user: User) -> str:
    return create_access_token({"sub": str(hkd_user.id), "role": hkd_user.role.value})


@pytest.fixture
async def bank_user(db_session: AsyncSession) -> User:
    user = User(
        email="bank_test@vietinbank.vn",
        hashed_password=hash_password("password123"),
        full_name="Cán bộ Tín dụng VietinBank",
        role=UserRole.BANK,
        business_name="VietinBank Chi nhánh 1",
    )
    db_session.add(user)
    await db_session.flush()
    await ensure_bank_org(
        db_session,
        user,
        code="VIETIN",
        name="VietinBank SME",
        contact_email="canbotindung@vietinbank.vn",
    )
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
def bank_token(bank_user: User) -> str:
    return create_access_token({"sub": str(bank_user.id), "role": bank_user.role.value})


@pytest.fixture
async def tax_user(db_session: AsyncSession) -> User:
    user = User(
        email="tax_test@gdt.gov.vn",
        hashed_password=hash_password("password123"),
        full_name="Chi cục Thuế Quận 1",
        role=UserRole.TAX,
        region="TP. Hồ Chí Minh",
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
def tax_token(tax_user: User) -> str:
    return create_access_token({"sub": str(tax_user.id), "role": tax_user.role.value})


@pytest.fixture
async def admin_user(db_session: AsyncSession) -> User:
    user = User(
        email="admin_test@believeledger.vn",
        hashed_password=hash_password("password123"),
        full_name="System Admin",
        role=UserRole.ADMIN,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
def admin_token(admin_user: User) -> str:
    return create_access_token({"sub": str(admin_user.id), "role": admin_user.role.value})
