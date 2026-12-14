# =============================================================================
# BelieveLedger - Backend (FastAPI + SQLAlchemy async + asyncpg)
#
# Multi-target Dockerfile:
#   target "dev"  → uvicorn --reload (hot-reload, dùng với docker-compose.dev.yml)
#   target "prod" → uvicorn production (mặc định)
#
# Best practices:
#   - python:3.12-slim (Debian) → asyncpg/bcrypt/pydantic có manylinux wheels,
#     không cần build toolchain như alpine.
#   - Chạy với user non-root (appuser) → giảm bề mặt tấn công.
#   - Tách layer dependencies (requirements.txt) trước code → cache build hiệu quả.
# =============================================================================

FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Hệ thống user non-root
RUN addgroup --system app && adduser --system --ingroup app app

# ── Layer dependencies (cache-friendly) ──────────────────────────────────────
# BuildKit cache mount: pip cache nằm ngoài image → image nhỏ, build nhanh hơn
# khi layer cache bị vỡ (vd. đổi 1 dòng requirements).
COPY requirements.txt ./
# Lưu ý: KHÔNG dùng --mount=type=cache - Railway builder không hỗ trợ
# (lỗi "missing the cacheKey prefix"). Docker Compose local vẫn build nhanh
# nhờ layer cache truyền thống (COPY requirements.txt tách layer).
RUN pip install -r requirements.txt

# ── Dev target: hot-reload ───────────────────────────────────────────────────
FROM base AS dev

COPY --chown=app:app app ./app
COPY --chown=app:app sample-data ./sample-data

USER app
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload", "--reload-dir", "/app/app", "--no-access-log"]

# ── Prod target (mặc định) ───────────────────────────────────────────────────
FROM base AS prod

COPY --chown=app:app app ./app
# Dữ liệu demo hiệu chuẩn (sample-data/*.csv) - seed demo accounts cần
# các file này khi SEED_DEMO_DATA=true (xem app/seed.py)
COPY --chown=app:app sample-data ./sample-data
USER app
EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD ["python", "-c", "import urllib.request,sys,os; port=os.environ.get('PORT','8000'); sys.exit(0 if urllib.request.urlopen(f'http://127.0.0.1:{port}/api/v1/health', timeout=3).status==200 else 1)"]

CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 2 --no-access-log"]
