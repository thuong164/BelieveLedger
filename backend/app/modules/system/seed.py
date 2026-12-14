from __future__ import annotations

import asyncio
import logging
from pathlib import Path

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.bank_orgs import portal_user_for_bank_org, seed_bank_organizations
from app.core.config import settings
from app.core.database import AsyncSessionLocal, engine
from app.core.security import hash_password, verify_password
from app.models import (
    AuditLog,
    BankOrganization,
    BankProfileReview,
    ConsentShare,
    ConsentStatus,
    CreditPassport,
    DataRequest,
    DataSource,
    Document,
    DocumentStatus,
    Transaction,
    TransactionCategory,
    User,
    UserRole,
)
from app.modules.analytics.service import (
    compute_financial_health,
    compute_per_metric_trust,
    compute_stress_test,
    forecast_cash_flow,
    get_cash_flow_summary,
)
from app.modules.consent.service import compute_consent_audit_hash
from app.modules.credit.service import (
    compute_standardized_risk_alerts,
    generate_passport,
)
from app.modules.ingestion.service import parse_electronic_invoice_xml, parse_upload
from app.modules.transactions.service import (
    classify_transaction,
    compute_transaction_trust_score,
)

logger = logging.getLogger("app.seed")

SAMPLE_DIR = Path(__file__).resolve().parents[3] / "sample-data"

DEMO_ACCOUNTS: list[dict] = [
    {
        "email": "demo-hkd@believeledger.vn",
        "password": "password123",
        "full_name": "Hộ Kinh Doanh Cà Phê Xanh",
        "role": UserRole.HKD,
        "business_name": "Hộ KD Cà Phê Xanh",
        "tax_code": "0312345678",
        "industry": "Dịch vụ ăn uống & F&B",
        "industry_group": "san_xuat_van_tai_xay_dung",
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-vietin@believeledger.vn",
        "password": "password123",
        "full_name": "Cán bộ Thẩm định VietinBank",
        "role": UserRole.BANK,
        "business_name": "VietinBank SME (Demo)",
        "industry": None,
        "industry_group": None,
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-vcb@believeledger.vn",
        "password": "password123",
        "full_name": "Cán bộ Thẩm định Vietcombank",
        "role": UserRole.BANK,
        "business_name": "Vietcombank (Demo)",
        "industry": None,
        "industry_group": None,
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-bidv@believeledger.vn",
        "password": "password123",
        "full_name": "Cán bộ Thẩm định BIDV",
        "role": UserRole.BANK,
        "business_name": "BIDV SME Banking (Demo)",
        "industry": None,
        "industry_group": None,
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-tax@believeledger.vn",
        "password": "password123",
        "full_name": "Cán bộ Quản lý Cơ Quan Thuế",
        "role": UserRole.TAX,
        "business_name": "Cơ Quan Thuế (Demo)",
        "industry": None,
        "industry_group": None,
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-admin@believeledger.vn",
        "password": "password123",
        "full_name": "Quản Trị Viên Hệ Thống",
        "role": UserRole.ADMIN,
        "business_name": "BelieveLedger Admin",
        "industry": None,
        "industry_group": None,
        "region": "TP. Hồ Chí Minh",
    },
    {
        "email": "demo-hkd2@believeledger.vn",
        "password": "password123",
        "full_name": "Hộ Kinh Doanh Nông Sản Tây Nguyên",
        "role": UserRole.HKD,
        "business_name": "Hộ KD Nông Sản Tây Nguyên",
        "tax_code": "6001234567",
        "industry": "Nông lâm nghiệp & Thủy sản",
        "industry_group": "phan_phoi_cung_cap_hang_hoa",
        "region": "Đắk Lắk",
    },
    {
        "email": "demo-hkd3@believeledger.vn",
        "password": "password123",
        "full_name": "Hộ Kinh Doanh Thời Trang May Mặc Hà Thành",
        "role": UserRole.HKD,
        "business_name": "Hộ KD Thời Trang Hà Thành",
        "tax_code": "0109876543",
        "industry": "Bán lẻ & Hàng tiêu dùng",
        "industry_group": "phan_phoi_cung_cap_hang_hoa",
        "region": "Hà Nội",
    },
]

HKD_SAMPLE_FILES: dict[str, list[tuple[str, DataSource]]] = {
    "demo-hkd@believeledger.vn": [
        ("hkd1_bank_statement.csv", DataSource.BANK_STATEMENT),
        ("hkd1_ecommerce_shopee.csv", DataSource.ECOMMERCE),
        ("hkd1_invoice.csv", DataSource.INVOICE),
        ("hkd1_pos_kiotviet.csv", DataSource.POS),
        ("hkd1_sample_invoice.xml", DataSource.INVOICE),
    ],
    "demo-hkd2@believeledger.vn": [
        ("hkd2_bank_statement.csv", DataSource.BANK_STATEMENT),
        ("hkd2_purchase_agri.csv", DataSource.POS),
        ("hkd2_invoice.csv", DataSource.INVOICE),
        ("hkd2_sample_invoice.xml", DataSource.INVOICE),
    ],
    "demo-hkd3@believeledger.vn": [
        ("hkd3_bank_statement.csv", DataSource.BANK_STATEMENT),
        ("hkd3_pos_kiotviet.csv", DataSource.POS),
        ("hkd3_ecommerce_shopee.csv", DataSource.ECOMMERCE),
        ("hkd3_invoice.csv", DataSource.INVOICE),
        ("hkd3_sample_invoice.xml", DataSource.INVOICE),
    ],
}

SAMPLE_FILES: list[tuple[str, DataSource]] = HKD_SAMPLE_FILES["demo-hkd@believeledger.vn"]


async def seed_demo_accounts(db: AsyncSession) -> int:
    created = 0
    for acc in DEMO_ACCOUNTS:
        result = await db.execute(select(User).where(User.email == acc["email"]))
        existing_user = result.scalar_one_or_none()
        if existing_user:
            try:
                password_matches = verify_password(acc["password"], existing_user.hashed_password)
            except (TypeError, ValueError):
                password_matches = False
            if not password_matches:
                existing_user.hashed_password = hash_password(acc["password"])
            existing_user.is_active = True
            if acc.get("industry_group") and not existing_user.industry_group:
                existing_user.industry_group = acc["industry_group"]
            continue
        user = User(
            email=acc["email"],
            hashed_password=hash_password(acc["password"]),
            full_name=acc["full_name"],
            role=acc["role"],
            business_name=acc.get("business_name"),
            tax_code=acc.get("tax_code"),
            industry=acc.get("industry"),
            industry_group=acc.get("industry_group"),
            region=acc.get("region"),
        )
        db.add(user)
        await db.flush()
        db.add(
            AuditLog(
                user_id=user.id,
                action="seed_demo_account",
                resource="user",
                details={"email": acc["email"], "role": acc["role"].value},
            )
        )
        created += 1
        logger.info("Seeded demo account: %s (role=%s)", acc["email"], acc["role"].value)
    return created


async def seed_demo_transactions(db: AsyncSession) -> int:
    all_sample_filenames = [fn for f_list in HKD_SAMPLE_FILES.values() for fn, _ in f_list]
    files_ok = all((SAMPLE_DIR / fn).exists() for fn in all_sample_filenames)

    seed_docs = (
        await db.execute(select(Document).where(Document.minio_path.like("seed://%")))
    ).scalars().all()
    stale = [d for d in seed_docs if (d.meta or {}).get("seed_version") != settings.seed_data_version]
    if stale and files_ok:
        stale_ids = [d.id for d in stale]
        await db.execute(delete(Transaction).where(Transaction.document_id.in_(stale_ids)))
        for doc in stale:
            await db.delete(doc)
        await db.flush()
        logger.info(
            "Seed version %s - thay thế %d bộ dữ liệu seed:// cũ",
            settings.seed_data_version, len(stale),
        )
    elif stale:
        logger.warning(
            "Seed version %s nhưng sample-data thiếu trong image - GIỮ dữ liệu cũ (%d bộ)",
            settings.seed_data_version, len(stale),
        )

    seeded_paths = {
        d.minio_path
        for d in seed_docs
        if (d.meta or {}).get("seed_version") == settings.seed_data_version
    }

    total = 0
    for email, file_specs in HKD_SAMPLE_FILES.items():
        result = await db.execute(select(User).where(User.email == email))
        hkd = result.scalar_one_or_none()
        if hkd is None:
            logger.warning("User %s không tồn tại - bỏ qua seed transactions", email)
            continue

        hkd_tx_count = 0
        for filename, source in file_specs:
            seed_path = f"seed://{filename}"
            if seed_path in seeded_paths:
                logger.info("Seed %s đã có (v%s) cho %s - bỏ qua", filename, settings.seed_data_version, email)
                continue
            path = SAMPLE_DIR / filename
            if not path.exists():
                logger.info("Skip %s - file không tồn tại (prod image?)", filename)
                continue
            content = path.read_bytes()
            try:
                rows = parse_upload(content, filename)
            except ValueError as exc:
                logger.warning("Skip %s - parse lỗi: %s", filename, exc)
                continue

            xml_meta = None
            if filename.lower().endswith(".xml"):
                try:
                    xml_meta = parse_electronic_invoice_xml(content, filename)
                except Exception as e:
                    logger.warning("Could not parse XML metadata: %s", e)

            doc_meta = {
                "row_count": len(rows),
                "seeded": True,
                "seed_version": settings.seed_data_version,
            }
            if xml_meta:
                doc_meta["xml_verification"] = xml_meta
                doc_meta["flags"] = xml_meta.get("flags", [])

            doc = Document(
                owner_id=hkd.id,
                filename=filename,
                source_type=source,
                minio_path=seed_path,
                status=DocumentStatus.PROCESSED,
                meta=doc_meta,
            )
            db.add(doc)
            await db.flush()

            for row in rows:
                cat = classify_transaction(row["description"], row["amount"])
                trust = 0.95 if (xml_meta and xml_meta.get("mccqt")) else compute_transaction_trust_score(source, True, row["amount"])
                db.add(
                    Transaction(
                        owner_id=hkd.id,
                        document_id=doc.id,
                        transaction_date=row["date"],
                        amount=row["amount"],
                        description=row["description"],
                        source=source,
                        category=TransactionCategory(cat),
                        auto_classified=True,
                        trust_score=trust,
                        is_anomaly=abs(row["amount"]) > 500_000_000,
                        normalized_data={"original_description": row["description"]},
                    )
                )
                total += 1
                hkd_tx_count += 1

        if hkd_tx_count > 0:
            hkd.data_version += 1
            logger.info("Seeded %d transactions cho %s (%s)", hkd_tx_count, email, hkd.business_name)

    if total:
        await db.flush()
        logger.info("Seeded tổng cộng %d transactions cho cả 3 Hộ Kinh Doanh", total)
    return total


BANK_FINANCE_SHARED_FIELDS = {
    "passport": True,
    "health_score": True,
    "trust_score": True,
    "cash_flow": True,
    "tax_readiness": True,
    "s1a": True,
    "s2a": True,
}

VIETIN_MASKED_SHARED_FIELDS = {
    "passport": True,
    "health_score": True,
    "trust_score": True,
    "cash_flow": True,
    "tax_readiness": False,
    "s1a": False,
    "s2a": False,
}

TAX_AUTHORITY_SHARED_FIELDS = {
    "s1a": True,
    "s2a": True,
    "tax_readiness": True,
}

# Persona-based bank consent configuration:
# VCB: Cà Phê Xanh (S1a, F&B) + Nông Sản Tây Nguyên (S2a, > 1 tỷ)
# BIDV: Cà Phê Xanh (Agri supply chain) + 1 pending input invoice DataRequest
# VIETIN: Thời Trang Hà Thành (Omnichannel) + Cà Phê Xanh (Masked: POS/Cash flow only, Tax locked)
BANK_CONSENT_PERSONAS: dict[str, dict[str, dict[str, bool]]] = {
    "VCB": {
        "demo-hkd@believeledger.vn": BANK_FINANCE_SHARED_FIELDS,
        "demo-hkd2@believeledger.vn": BANK_FINANCE_SHARED_FIELDS,
    },
    "BIDV": {
        "demo-hkd@believeledger.vn": BANK_FINANCE_SHARED_FIELDS,
    },
    "VIETIN": {
        "demo-hkd3@believeledger.vn": BANK_FINANCE_SHARED_FIELDS,
        "demo-hkd@believeledger.vn": VIETIN_MASKED_SHARED_FIELDS,
    },
}


async def seed_demo_consents(db: AsyncSession) -> int:
    from datetime import datetime, timedelta, timezone

    now = datetime.now(timezone.utc)
    expires_180d = now + timedelta(days=180)
    created = 0

    tax_res = await db.execute(select(User).where(User.email == "demo-tax@believeledger.vn"))
    tax_user = tax_res.scalar_one_or_none()

    bank_orgs = (await db.execute(select(BankOrganization))).scalars().all()
    org_by_code = {org.code: org for org in bank_orgs}

    hkd_users_res = await db.execute(select(User).where(User.role == UserRole.HKD))
    hkd_users = hkd_users_res.scalars().all()
    hkd_by_email = {hkd.email: hkd for hkd in hkd_users}

    # 1. Tax Authority Consents (full S1a, S2a, tax_readiness across all HKDs)
    if tax_user:
        for hkd in hkd_users:
            existing_tax_consent = (
                await db.execute(
                    select(ConsentShare).where(
                        ConsentShare.owner_id == hkd.id,
                        ConsentShare.recipient_id == tax_user.id,
                        ConsentShare.bank_org_id.is_(None),
                        ConsentShare.status == ConsentStatus.ACTIVE,
                    )
                )
            ).scalar_one_or_none()

            if not existing_tax_consent:
                db.add(
                    ConsentShare(
                        owner_id=hkd.id,
                        recipient_id=tax_user.id,
                        bank_org_id=None,
                        shared_fields=dict(TAX_AUTHORITY_SHARED_FIELDS),
                        status=ConsentStatus.ACTIVE,
                        created_at=now,
                        expires_at=expires_180d,
                        audit_hash=compute_consent_audit_hash(
                            hkd.id, tax_user.id, None, TAX_AUTHORITY_SHARED_FIELDS, now
                        ),
                    )
                )
                created += 1
            else:
                existing_tax_consent.shared_fields = dict(TAX_AUTHORITY_SHARED_FIELDS)
                existing_tax_consent.audit_hash = compute_consent_audit_hash(
                    hkd.id, tax_user.id, None, TAX_AUTHORITY_SHARED_FIELDS, existing_tax_consent.created_at or now
                )
                exp = existing_tax_consent.expires_at
                if exp and exp.tzinfo is None:
                    exp = exp.replace(tzinfo=timezone.utc)
                if not exp or exp < now:
                    existing_tax_consent.expires_at = expires_180d

    # 2. Bank Consents per Multi-Tenant Persona
    for code, target_hkds in BANK_CONSENT_PERSONAS.items():
        org = org_by_code.get(code)
        if not org:
            continue
        portal_user = await portal_user_for_bank_org(db, org.id)
        if not portal_user:
            continue

        for hkd_email, fields in target_hkds.items():
            hkd = hkd_by_email.get(hkd_email)
            if not hkd:
                continue

            existing_bank_consent = (
                await db.execute(
                    select(ConsentShare).where(
                        ConsentShare.owner_id == hkd.id,
                        ConsentShare.bank_org_id == org.id,
                    )
                )
            ).scalar_one_or_none()

            consent_id: int | None = None
            if existing_bank_consent:
                existing_bank_consent.status = ConsentStatus.ACTIVE
                existing_bank_consent.recipient_id = portal_user.id
                existing_bank_consent.shared_fields = dict(fields)
                existing_bank_consent.audit_hash = compute_consent_audit_hash(
                    hkd.id, portal_user.id, org.id, fields, existing_bank_consent.created_at or now
                )
                exp = existing_bank_consent.expires_at
                if exp and exp.tzinfo is None:
                    exp = exp.replace(tzinfo=timezone.utc)
                if not exp or exp < now:
                    existing_bank_consent.expires_at = expires_180d
                consent_id = existing_bank_consent.id
                created += 1
            else:
                new_consent = ConsentShare(
                    owner_id=hkd.id,
                    recipient_id=portal_user.id,
                    bank_org_id=org.id,
                    shared_fields=dict(fields),
                    status=ConsentStatus.ACTIVE,
                    created_at=now,
                    expires_at=expires_180d,
                    audit_hash=compute_consent_audit_hash(
                        hkd.id, portal_user.id, org.id, fields, now
                    ),
                )
                db.add(new_consent)
                await db.flush()
                consent_id = new_consent.id
                created += 1

            # Seed specific workflows for BIDV (Agri supply chain)
            if code == "BIDV" and hkd_email == "demo-hkd@believeledger.vn":
                existing_req = (
                    await db.execute(
                        select(DataRequest).where(
                            DataRequest.bank_org_id == org.id,
                            DataRequest.hkd_user_id == hkd.id,
                            DataRequest.request_type == "invoice_vat_input",
                        )
                    )
                ).scalar_one_or_none()

                if not existing_req:
                    db.add(
                        DataRequest(
                            bank_user_id=portal_user.id,
                            bank_org_id=org.id,
                            consent_id=consent_id,
                            hkd_user_id=hkd.id,
                            request_type="invoice_vat_input",
                            message="Yêu cầu bổ sung hóa đơn GTGT điện tử đầu vào mua hạt cà phê nguyên liệu từ Hộ KD Nông Sản Tây Nguyên để hoàn tất hồ sơ thẩm định hạn mức tài trợ chuỗi cung ứng nông sản.",
                            status="pending",
                            created_at=now,
                        )
                    )
                    created += 1

                existing_review = (
                    await db.execute(
                        select(BankProfileReview).where(
                            BankProfileReview.bank_org_id == org.id,
                            BankProfileReview.owner_id == hkd.id,
                        )
                    )
                ).scalar_one_or_none()

                if not existing_review:
                    db.add(
                        BankProfileReview(
                            bank_org_id=org.id,
                            owner_id=hkd.id,
                            marked_missing_documents=True,
                            note="Chờ bổ sung hóa đơn GTGT đầu vào từ Hộ KD Nông Sản Tây Nguyên theo quy trình tài trợ chuỗi nông sản.",
                            updated_by_user_id=portal_user.id,
                        )
                    )
                    created += 1
                else:
                    existing_review.marked_missing_documents = True
                    if not existing_review.note:
                        existing_review.note = "Chờ bổ sung hóa đơn GTGT đầu vào từ Hộ KD Nông Sản Tây Nguyên theo quy trình tài trợ chuỗi nông sản."

        # Revoke consents for HKDs not in target_hkds for this bank org (Luật 91/2025/QH15 & Nghị định 13/2023 multi-tenant isolation)
        for hkd in hkd_users:
            if hkd.email not in target_hkds:
                revoked_consent = (
                    await db.execute(
                        select(ConsentShare).where(
                            ConsentShare.owner_id == hkd.id,
                            ConsentShare.bank_org_id == org.id,
                            ConsentShare.status == ConsentStatus.ACTIVE,
                        )
                    )
                ).scalar_one_or_none()
                if revoked_consent:
                    revoked_consent.status = ConsentStatus.REVOKED

    if created:
        await db.flush()
        logger.info("Seeded %d demo consent shares across HKD, Tax and Banks.", created)
    return created


async def prewarm_demo_caches(db: AsyncSession) -> None:
    result = await db.execute(
        select(User).where(User.role == UserRole.HKD, User.email.like("demo-%"))
    )
    for user in result.scalars().all():
        try:
            await get_cash_flow_summary(db, user.id)
            await compute_financial_health(db, user.id)
            await forecast_cash_flow(db, user.id, horizon=30)
            await compute_stress_test(db, user.id)
            await compute_standardized_risk_alerts(db, user.id)
            await compute_per_metric_trust(db, user.id)
        except Exception:
            logger.warning("Pre-warm cache failed for user %s", user.email, exc_info=True)


async def seed_demo_passports(db: AsyncSession) -> int:
    created = 0
    hkd_users_res = await db.execute(select(User).where(User.role == UserRole.HKD))
    hkd_users = hkd_users_res.scalars().all()

    for hkd in hkd_users:
        existing = (
            await db.execute(
                select(CreditPassport)
                .where(CreditPassport.owner_id == hkd.id)
                .order_by(CreditPassport.created_at.desc())
            )
        ).scalars().first()

        if not existing:
            try:
                await generate_passport(db, hkd)
                created += 1
            except Exception as exc:
                logger.warning("Could not generate passport for user %s: %s", hkd.email, exc)

    if created:
        await db.flush()
        logger.info("Seeded %d demo Credit Passports.", created)
    return created


async def main() -> None:
    """Entrypoint: python -m app.modules.system.seed"""
    try:
        if not settings.seed_demo_data:
            logger.info("SEED_DEMO_DATA=false - bỏ qua seed demo accounts")
            return

        async with AsyncSessionLocal() as db:
            users = await seed_demo_accounts(db)
            await db.commit()
            txs = await seed_demo_transactions(db)
            bank_seed = await seed_bank_organizations(db)
            consents = await seed_demo_consents(db)
            passports = await seed_demo_passports(db)
            await db.commit()
            await prewarm_demo_caches(db)
            logger.info(
                "Seed hoàn tất: %d user mới, %d giao dịch, bank_orgs=%s, %d consents, %d passports",
                users, txs, bank_seed, consents, passports,
            )
    finally:
        await engine.dispose()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())
