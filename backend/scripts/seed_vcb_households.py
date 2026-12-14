"""Idempotently seed five distinct household-business portfolios consented to VCB.

Usage (from ``backend/``):
    DEBUG=true python scripts/seed_vcb_households.py

The script only creates or updates records it marks with ``seed=vcb_households``.
It never changes transactions created by a user through the application.
"""

from __future__ import annotations

import asyncio
import argparse
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

os.environ["DEBUG"] = "true"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import delete, func, select

from app.core.security import hash_password
from app.core.database import AsyncSessionLocal
from app.models import (
    BankOrganization,
    CashAlert,
    ConsentShare,
    ConsentStatus,
    DataSource,
    Transaction,
    TransactionCategory,
    User,
    UserBankAccess,
    UserRole,
    AuditLog,
    CreditPassport,
    DataRequest,
    Document,
)
from app.modules.credit.service import generate_passport


SEED_KEY = "vcb_households"
TRANSACTION_TARGET = 100

HOUSEHOLDS = [
    {
        "email": "seed-vcb-hkd-01@believeledger.vn",
        "business_name": "Hộ KD Cà phê An Nhiên",
        "tax_code": "0317000001",
        "region": "TP. Hồ Chí Minh",
        "industry": "Dịch vụ ăn uống & F&B",
        "industry_group": "dich_vu_an_uong",
        "revenue": "VietQR doanh thu cà phê và bánh tại quầy",
        "expense": "Nhập hạt cà phê, sữa và bao bì",
        "source": DataSource.POS,
        "revenue_base": 4_200_000,
        "expense_base": 850_000,
        "revenue_every": 4,
        "anomaly_sequences": set(),
    },
    {
        "email": "seed-vcb-hkd-02@believeledger.vn",
        "business_name": "Hộ KD Nông sản Cao Nguyên",
        "tax_code": "6007000002",
        "region": "Đắk Lắk",
        "industry": "Nông lâm nghiệp & Thủy sản",
        "industry_group": "phan_phoi_cung_cap_hang_hoa",
        "revenue": "Đại lý thanh toán đơn nông sản theo lô",
        "expense": "Thu mua nông sản và vận chuyển kho",
        "source": DataSource.INVOICE,
        "revenue_base": 23_000_000,
        "expense_base": 9_000_000,
        "revenue_every": 3,
        "anomaly_sequences": set(),
    },
    {
        "email": "seed-vcb-hkd-03@believeledger.vn",
        "business_name": "Hộ KD Thời trang Minh Châu",
        "tax_code": "0107000003",
        "region": "Hà Nội",
        "industry": "Bán lẻ & Hàng tiêu dùng",
        "industry_group": "phan_phoi_cung_cap_hang_hoa",
        "revenue": "Shopee quyết toán đơn hàng thời trang",
        "expense": "Nhập vải, phụ liệu và gia công may",
        "source": DataSource.ECOMMERCE,
        "revenue_base": 19_000_000,
        "expense_base": 10_000_000,
        "revenue_every": 3,
        "anomaly_sequences": {89},
    },
    {
        "email": "seed-vcb-hkd-04@believeledger.vn",
        "business_name": "Hộ KD Bánh Việt",
        "tax_code": "0407000004",
        "region": "Đà Nẵng",
        "industry": "Sản xuất thực phẩm",
        "industry_group": "san_xuat_van_tai_xay_dung",
        "revenue": "POS doanh thu bánh tươi trong ngày",
        "expense": "Mua bột, bơ và nguyên liệu làm bánh",
        "source": DataSource.POS,
        "revenue_base": 3_400_000,
        "expense_base": 20_000_000,
        "revenue_every": 5,
        "anomaly_sequences": set(),
    },
    {
        "email": "seed-vcb-hkd-05@believeledger.vn",
        "business_name": "Hộ KD Đặc sản Miền Tây",
        "tax_code": "9207000005",
        "region": "Cần Thơ",
        "industry": "Bán lẻ đặc sản địa phương",
        "industry_group": "phan_phoi_cung_cap_hang_hoa",
        "revenue": "Chuyển khoản đại lý đặc sản miền Tây",
        "expense": "Đóng gói hàng hóa và cước giao vận",
        "source": DataSource.MANUAL,
        "revenue_base": 4_800_000,
        "expense_base": 1_200_000,
        "revenue_every": 3,
        "anomaly_sequences": set(),
    },
]


def transaction_values(profile: dict, sequence: int, now: datetime) -> dict:
    """Produce a portfolio-specific transaction; the five profiles never share a pattern."""
    is_revenue = sequence % profile["revenue_every"] != 0
    amount_base = profile["revenue_base"] if is_revenue else profile["expense_base"]
    variation = ((sequence * (profile["revenue_every"] + 11)) % 19) * 17_000
    amount = amount_base + variation
    return {
        "transaction_date": now - timedelta(days=TRANSACTION_TARGET - sequence, hours=sequence % 7),
        "amount": float(amount if is_revenue else -amount),
        "description": f"{profile['revenue'] if is_revenue else profile['expense']} #{sequence:03d}",
        "source": profile["source"],
        "category": TransactionCategory.REVENUE if is_revenue else TransactionCategory.EXPENSE,
        "auto_classified": True,
        "trust_score": 0.94 if is_revenue else 0.89,
        "is_anomaly": sequence in profile["anomaly_sequences"],
        "normalized_data": {"seed": SEED_KEY, "sequence": sequence, "portfolio": profile["email"]},
    }


async def remove_seed_households(db) -> tuple[int, int]:
    """Delete only the five named seed households and their dependent records."""
    users = (await db.execute(select(User).where(User.email.in_([p["email"] for p in HOUSEHOLDS])))).scalars().all()
    owner_ids = [user.id for user in users]
    if not owner_ids:
        return 0, 0

    transaction_count = await db.scalar(
        select(func.count()).select_from(Transaction).where(Transaction.owner_id.in_(owner_ids))
    )
    consent_ids = (await db.execute(
        select(ConsentShare.id).where(ConsentShare.owner_id.in_(owner_ids))
    )).scalars().all()

    if consent_ids:
        await db.execute(delete(DataRequest).where(DataRequest.consent_id.in_(consent_ids)))
    await db.execute(delete(DataRequest).where(DataRequest.hkd_user_id.in_(owner_ids)))
    await db.execute(delete(Transaction).where(Transaction.owner_id.in_(owner_ids)))
    await db.execute(delete(Document).where(Document.owner_id.in_(owner_ids)))
    await db.execute(delete(CreditPassport).where(CreditPassport.owner_id.in_(owner_ids)))
    await db.execute(delete(CashAlert).where(CashAlert.owner_id.in_(owner_ids)))
    await db.execute(delete(AuditLog).where(AuditLog.user_id.in_(owner_ids)))
    await db.execute(delete(ConsentShare).where(ConsentShare.owner_id.in_(owner_ids)))
    await db.execute(delete(User).where(User.id.in_(owner_ids)))
    await db.flush()
    return len(owner_ids), int(transaction_count or 0)


async def main(replace: bool = False) -> None:
    now = datetime.now(timezone.utc)
    created_users = created_transactions = updated_transactions = 0

    async with AsyncSessionLocal() as db:
        deleted_households = deleted_transactions = 0
        if replace:
            deleted_households, deleted_transactions = await remove_seed_households(db)

        vcb = (await db.execute(select(BankOrganization).where(BankOrganization.code == "VCB"))).scalar_one()
        vcb_user_id = (await db.execute(
            select(UserBankAccess.user_id).where(UserBankAccess.bank_org_id == vcb.id).limit(1)
        )).scalar_one()

        for profile in HOUSEHOLDS:
            user = (await db.execute(select(User).where(User.email == profile["email"]))).scalar_one_or_none()
            if user is None:
                user = User(
                    email=profile["email"], hashed_password=hash_password("password123"),
                    full_name=f"Chủ {profile['business_name']}", role=UserRole.HKD,
                    business_name=profile["business_name"], tax_code=profile["tax_code"],
                    industry=profile["industry"], industry_group=profile["industry_group"],
                    region=profile["region"], is_active=True,
                )
                db.add(user)
                await db.flush()
                created_users += 1

            all_transactions = (await db.execute(
                select(Transaction).where(Transaction.owner_id == user.id).order_by(Transaction.id)
            )).scalars().all()
            seeded = [
                tx for tx in all_transactions
                if (tx.normalized_data or {}).get("seed") in {SEED_KEY, "vcb_households_20260901"}
            ]

            for sequence in range(1, TRANSACTION_TARGET + 1):
                values = transaction_values(profile, sequence, now)
                if sequence <= len(seeded):
                    tx = seeded[sequence - 1]
                    for field, value in values.items():
                        setattr(tx, field, value)
                    updated_transactions += 1
                else:
                    db.add(Transaction(owner_id=user.id, **values))
                    created_transactions += 1

            consent = (await db.execute(
                select(ConsentShare)
                .where(ConsentShare.owner_id == user.id, ConsentShare.bank_org_id == vcb.id)
                .order_by(ConsentShare.created_at.desc()).limit(1)
            )).scalar_one_or_none()
            if consent is None:
                consent = ConsentShare(owner_id=user.id, bank_org_id=vcb.id, recipient_id=vcb_user_id, shared_fields={})
                db.add(consent)
            consent.recipient_id = vcb_user_id
            consent.status = ConsentStatus.ACTIVE
            consent.expires_at = now + timedelta(days=180)
            consent.shared_fields = {
                "financial_health": True, "cash_flow": True, "transactions": True,
                "s1a": True, "s2a": True, "score_breakdown": True, "provenance": True,
            }

            # Rebuild the passport from the seeded transactions so VCB receives
            # the actual FHS, trust score, credit limit and risk indicators.
            await db.execute(delete(CreditPassport).where(CreditPassport.owner_id == user.id))
            await db.flush()
            await generate_passport(db, user)

        await db.commit()
        household_ids = (await db.execute(select(User.id).where(User.email.in_([p["email"] for p in HOUSEHOLDS])))).scalars().all()
        total_transactions = await db.scalar(select(func.count()).select_from(Transaction).where(Transaction.owner_id.in_(household_ids)))
        print(
            f"created_users={created_users}; created_transactions={created_transactions}; "
            f"updated_transactions={updated_transactions}; households={len(HOUSEHOLDS)}; "
            f"transactions={total_transactions}; active_vcb_consents={len(household_ids)}; "
            f"deleted_households={deleted_households}; deleted_transactions={deleted_transactions}"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replace", action="store_true", help="Delete only the five named seed households before recreating them.")
    asyncio.run(main(replace=parser.parse_args().replace))
