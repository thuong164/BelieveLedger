from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine


async def _column_exists(conn, table: str, column: str) -> bool:
    result = await conn.execute(
        text(
            "SELECT COUNT(*) FROM information_schema.columns "
            "WHERE table_schema = 'public' AND table_name = :table AND column_name = :column"
        ),
        {"table": table, "column": column},
    )
    return result.scalar_one() > 0


async def _table_exists(conn, table: str) -> bool:
    result = await conn.execute(
        text(
            "SELECT COUNT(*) FROM information_schema.tables "
            "WHERE table_schema = 'public' AND table_name = :table"
        ),
        {"table": table},
    )
    return result.scalar_one() > 0


async def run_migrations(engine: AsyncEngine) -> None:
    """Đồng bộ schema PostgreSQL với models (create_all không alter bảng cũ)."""
    async with engine.begin() as conn:
        # Tránh treo vô hạn khi ALTER chờ lock (Supabase pooler / session cũ).
        await conn.execute(text("SET LOCAL lock_timeout = '5s'"))
        await conn.execute(text("SET LOCAL statement_timeout = '20s'"))

        # Bảng transactions cũ (uuid + occurred_at) không tương thích - drop và tạo lại
        if await _table_exists(conn, "transactions"):
            if not await _column_exists(conn, "transactions", "transaction_date"):
                await conn.execute(text("DROP TABLE transactions CASCADE"))

        # Bảng credit_passports cũ (uuid, snapshot) không tương thích - drop và tạo lại
        if await _table_exists(conn, "credit_passports"):
            if not await _column_exists(conn, "credit_passports", "passport_code"):
                await conn.execute(text("DROP TABLE credit_passports CASCADE"))

        # Bổ sung cột thiếu trên các bảng còn lại (chỉ khi bảng đã tồn tại -
        # với DB mới, create_all sẽ tạo bảng đầy đủ, không cần patch này)
        if await _table_exists(conn, "documents"):
            await conn.execute(text("ALTER TABLE documents ADD COLUMN IF NOT EXISTS meta JSONB"))

        if await _table_exists(conn, "users"):
            await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS industry_group VARCHAR(100)"))
            await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS data_version INTEGER NOT NULL DEFAULT 1"))

        if not await _table_exists(conn, "bank_organizations"):
            await conn.execute(text(
                "CREATE TABLE IF NOT EXISTS bank_organizations ("
                "id SERIAL PRIMARY KEY, "
                "code VARCHAR(32) UNIQUE NOT NULL, "
                "name VARCHAR(255) NOT NULL, "
                "contact_email VARCHAR(255) NOT NULL, "
                "is_active BOOLEAN DEFAULT TRUE, "
                "created_at TIMESTAMPTZ DEFAULT NOW()"
                ")"
            ))

        if await _table_exists(conn, "users") and not await _table_exists(conn, "user_bank_access"):
            await conn.execute(text(
                "CREATE TABLE IF NOT EXISTS user_bank_access ("
                "id SERIAL PRIMARY KEY, "
                "user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, "
                "bank_org_id INTEGER REFERENCES bank_organizations(id) ON DELETE CASCADE, "
                "created_at TIMESTAMPTZ DEFAULT NOW(), "
                "CONSTRAINT uq_user_bank_access_user_org UNIQUE (user_id, bank_org_id)"
                ")"
            ))

        if await _table_exists(conn, "data_requests"):
            await conn.execute(text("ALTER TABLE data_requests ADD COLUMN IF NOT EXISTS response_message TEXT"))
            await conn.execute(text("ALTER TABLE data_requests ADD COLUMN IF NOT EXISTS responded_at TIMESTAMPTZ"))
            await conn.execute(text("ALTER TABLE data_requests ADD COLUMN IF NOT EXISTS bank_org_id INTEGER REFERENCES bank_organizations(id)"))
            await conn.execute(text("ALTER TABLE data_requests ADD COLUMN IF NOT EXISTS consent_id INTEGER REFERENCES consent_shares(id)"))

        if await _table_exists(conn, "consent_shares"):
            await conn.execute(text("ALTER TABLE consent_shares ADD COLUMN IF NOT EXISTS bank_org_id INTEGER REFERENCES bank_organizations(id)"))
            await conn.execute(text("ALTER TABLE consent_shares ADD COLUMN IF NOT EXISTS audit_hash VARCHAR(64)"))

        if await _table_exists(conn, "users") and await _table_exists(conn, "bank_organizations"):
            await conn.execute(text(
                "CREATE TABLE IF NOT EXISTS bank_profile_reviews ("
                "id SERIAL PRIMARY KEY, bank_org_id INTEGER NOT NULL REFERENCES bank_organizations(id) ON DELETE CASCADE, "
                "owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, "
                "marked_missing_documents BOOLEAN NOT NULL DEFAULT FALSE, note TEXT, "
                "updated_by_user_id INTEGER REFERENCES users(id), created_at TIMESTAMPTZ DEFAULT NOW(), "
                "updated_at TIMESTAMPTZ DEFAULT NOW(), "
                "CONSTRAINT uq_bank_profile_review_org_owner UNIQUE (bank_org_id, owner_id))"
            ))
            await conn.execute(text("ALTER TABLE bank_profile_reviews ADD COLUMN IF NOT EXISTS approved_by_1 INTEGER REFERENCES users(id)"))
            await conn.execute(text("ALTER TABLE bank_profile_reviews ADD COLUMN IF NOT EXISTS approved_by_2 INTEGER REFERENCES users(id)"))

        if await _table_exists(conn, "consent_shares") and await _table_exists(conn, "bank_organizations"):
            await conn.execute(text(
                "CREATE TABLE IF NOT EXISTS bank_extractions ("
                "id SERIAL PRIMARY KEY, bank_org_id INTEGER NOT NULL REFERENCES bank_organizations(id) ON DELETE CASCADE, "
                "owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, "
                "consent_id INTEGER NOT NULL REFERENCES consent_shares(id) ON DELETE CASCADE, "
                "bank_user_id INTEGER NOT NULL REFERENCES users(id), fee_vnd INTEGER NOT NULL DEFAULT 200000, "
                "status VARCHAR(32) NOT NULL DEFAULT 'completed', idempotency_key VARCHAR(128), "
                "created_at TIMESTAMPTZ DEFAULT NOW(), "
                "CONSTRAINT uq_bank_extraction_org_consent UNIQUE (bank_org_id, consent_id), "
                "CONSTRAINT uq_bank_extraction_org_idempotency UNIQUE (bank_org_id, idempotency_key))"
            ))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_bank_extractions_org_created ON bank_extractions(bank_org_id, created_at DESC)"))

        # Performance indexes synchronization from models.py
        if await _table_exists(conn, "transactions"):
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_owner_date ON transactions (owner_id, transaction_date)"))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_owner_category ON transactions (owner_id, category)"))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_owner_anomaly ON transactions (owner_id, is_anomaly)"))
        if await _table_exists(conn, "consent_shares"):
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_consent_shares_recipient_status_expires ON consent_shares (recipient_id, status, expires_at)"))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_consent_shares_bank_org_status_expires ON consent_shares (bank_org_id, status, expires_at)"))
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_consent_shares_owner_status ON consent_shares (owner_id, status)"))
        if await _table_exists(conn, "credit_passports"):
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_credit_passports_owner_created ON credit_passports (owner_id, created_at DESC)"))
        if await _table_exists(conn, "documents"):
            await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_documents_owner_id ON documents (owner_id)"))
        if await _table_exists(conn, "bank_profile_reviews"):
            await conn.execute(text("DROP INDEX IF EXISTS ix_bank_profile_reviews_org_owner"))


async def run_bank_migrations(engine: AsyncEngine) -> None:
    """Apply only the additive Bank schema required by the appraisal workflow."""
    async with engine.begin() as conn:
        await conn.execute(text(
            "CREATE TABLE IF NOT EXISTS bank_profile_reviews ("
            "id SERIAL PRIMARY KEY, bank_org_id INTEGER NOT NULL REFERENCES bank_organizations(id) ON DELETE CASCADE, "
            "owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, "
            "marked_missing_documents BOOLEAN NOT NULL DEFAULT FALSE, note TEXT, "
            "updated_by_user_id INTEGER REFERENCES users(id), created_at TIMESTAMPTZ DEFAULT NOW(), "
            "updated_at TIMESTAMPTZ DEFAULT NOW(), "
            "CONSTRAINT uq_bank_profile_review_org_owner UNIQUE (bank_org_id, owner_id))"
        ))
        await conn.execute(text("ALTER TABLE bank_profile_reviews ADD COLUMN IF NOT EXISTS approved_by_1 INTEGER REFERENCES users(id)"))
        await conn.execute(text("ALTER TABLE bank_profile_reviews ADD COLUMN IF NOT EXISTS approved_by_2 INTEGER REFERENCES users(id)"))
        await conn.execute(text(
            "CREATE TABLE IF NOT EXISTS bank_extractions ("
            "id SERIAL PRIMARY KEY, bank_org_id INTEGER NOT NULL REFERENCES bank_organizations(id) ON DELETE CASCADE, "
            "owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, "
            "consent_id INTEGER NOT NULL REFERENCES consent_shares(id) ON DELETE CASCADE, "
            "bank_user_id INTEGER NOT NULL REFERENCES users(id), fee_vnd INTEGER NOT NULL DEFAULT 200000, "
            "status VARCHAR(32) NOT NULL DEFAULT 'completed', idempotency_key VARCHAR(128), "
            "created_at TIMESTAMPTZ DEFAULT NOW(), "
            "CONSTRAINT uq_bank_extraction_org_consent UNIQUE (bank_org_id, consent_id), "
            "CONSTRAINT uq_bank_extraction_org_idempotency UNIQUE (bank_org_id, idempotency_key))"
        ))
        await conn.execute(text("CREATE INDEX IF NOT EXISTS ix_bank_extractions_org_created ON bank_extractions(bank_org_id, created_at DESC)"))
