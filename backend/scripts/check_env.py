"""Kiểm tra backend/.env - không in mật khẩu hay secret."""
from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_FILE = BACKEND_DIR / ".env"


def _load_env_keys(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    data: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, value = stripped.split("=", 1)
        data[key.strip()] = value.strip().strip('"').strip("'")
    return data


def main() -> int:
    print(f"Checking {ENV_FILE}")
    if not ENV_FILE.is_file():
        print("  [FAIL] backend/.env chua ton tai - copy tu backend/.env.example")
        return 1

    env = _load_env_keys(ENV_FILE)
    ok = True

    db = env.get("DATABASE_URL", "")
    if not db:
        print("  [FAIL] DATABASE_URL thieu")
        ok = False
    elif "supabase" in db.lower():
        print("  [OK]   DATABASE_URL -> Supabase")
        if "ssl=require" not in db.lower():
            print("  [WARN] Supabase nen co ?ssl=require trong DATABASE_URL")
    elif "127.0.0.1" in db or "localhost" in db:
        print("  [FAIL] DATABASE_URL tro local Postgres - chi dung Supabase")
        ok = False
    else:
        print("  [WARN] DATABASE_URL khong ro nguon - can tro Supabase pooler")

    jwt = env.get("JWT_SECRET_KEY", "")
    debug = env.get("DEBUG", "false").lower() in {"1", "true", "yes"}
    if jwt == "change-me" and not debug:
        print("  [FAIL] JWT_SECRET_KEY=change-me voi DEBUG=false")
        ok = False
    elif not jwt:
        print("  [WARN] JWT_SECRET_KEY thieu")
    else:
        print("  [OK]   JWT_SECRET_KEY da cau hinh")

    minio = env.get("MINIO_ENDPOINT", "")
    if minio:
        print(f"  [OK]   MINIO_ENDPOINT -> {minio} (local Docker)")
    else:
        print("  [WARN] MINIO_ENDPOINT thieu - upload se fallback backend/storage/")

    if env.get("VITE_API_URL"):
        print("  [WARN] VITE_API_URL trong backend/.env - xoa, chuyen sang frontend/.env")

    frontend_env = BACKEND_DIR.parent / "frontend" / ".env"
    if frontend_env.is_file():
        fe = _load_env_keys(frontend_env)
        api = fe.get("VITE_API_URL", "")
        if api.startswith("http://localhost:8000") or api.startswith("http://127.0.0.1:8000"):
            print("  [WARN] frontend/.env VITE_API_URL goi thang backend -> de loi CORS")
            print("         Dat VITE_API_URL=/api/v1 (Vite proxy)")
        elif api == "/api/v1" or not api:
            print("  [OK]   frontend VITE_API_URL -> Vite proxy")
        else:
            print("  [OK]   frontend VITE_API_URL (deploy URL)")
    else:
        print("  [INFO] frontend/.env chua co - dung frontend/.env.development")

    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
