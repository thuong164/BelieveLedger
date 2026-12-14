from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = _BACKEND_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE_PATH) if ENV_FILE_PATH.is_file() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/postgres"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            val = v.strip()
            if val.startswith("postgres://"):
                return val.replace("postgres://", "postgresql+asyncpg://", 1)
            if val.startswith("postgresql://") and not val.startswith("postgresql+"):
                return val.replace("postgresql://", "postgresql+asyncpg://", 1)
            return val
    jwt_secret_key: str = "change-me"

    @field_validator("jwt_secret_key", mode="before")
    @classmethod
    def fallback_secret_key(cls, v: str) -> str:
        if v and v != "change-me":
            return v
        import os
        return os.environ.get("JWT_SECRET_KEY") or os.environ.get("SECRET_KEY") or (v if v else "change-me")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "believeledger_minio"
    minio_secret_key: str = "believeledger_minio_secret"
    minio_bucket: str = "believeledger-files"
    minio_secure: bool = False

    app_name: str = "BelieveLedger API"
    app_version: str = "1.0.0"
    cors_origins: str = (
        "https://believeledger-demo.vercel.app "
        "https://frontend-three-snowy-51.vercel.app "
        "http://localhost:5173 http://127.0.0.1:5173 "
        "http://localhost:5174 http://127.0.0.1:5174"
    )
    debug: bool = False
    # Seed demo accounts (demo-hkd/bank/tax@believeledger.vn) lúc container startup.
    # Demo là tính năng cốt lõi Landing Page (1-Click demo) - bật mặc định,
    # tắt an toàn bằng SEED_DEMO_DATA=false.
    seed_demo_data: bool = True
    # Phiên bản dữ liệu demo (sample-data/*.csv - xem sample-data/PROVENANCE.md).
    # Bump khi đổi nội dung CSV → container restart sẽ THAY THẾ dữ liệu seed
    # cũ (chỉ document seed://, không đụng file upload thủ công).
    seed_data_version: str = "2026.11"

    @property
    def cors_origin_list(self) -> list[str]:
        import re
        return [o.strip() for o in re.split(r"[,;\s]+", self.cors_origins) if o.strip()]


settings = Settings()
