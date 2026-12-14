# =============================================================================
# BelieveLedger - Frontend (Vite + React 19 + TS, package manager: pnpm)
#
# Multi-target Dockerfile:
#   target "dev"  → vite dev server (hot-reload, dùng với docker-compose.dev.yml)
#   target "prod" → build tĩnh → nginx (SPA fallback + proxy /api → backend)
#
# Best practices:
#   - pnpm --frozen-lockfile → build reproducible từ pnpm-lock.yaml.
#   - deps layer tách khỏi source → cache build hiệu quả.
#   - VITE_API_URL là build-time ARG (biến Vite được nén vào bundle lúc build).
# =============================================================================

# ── Stage: dependencies ──────────────────────────────────────────────────────
FROM node:22-alpine AS deps
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
# Lưu ý: KHÔNG dùng --mount=type=cache - Railway builder không hỗ trợ
# (lỗi "missing the cacheKey prefix"). Local build vẫn dùng layer cache.
RUN pnpm install --frozen-lockfile

# ── Stage: build (production bundle) ─────────────────────────────────────────
FROM deps AS build
COPY . .
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm build

# ── Stage: dev (hot-reload) ──────────────────────────────────────────────────
FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["pnpm", "dev", "--host", "0.0.0.0"]

# ── Stage: prod (nginx) ──────────────────────────────────────────────────────
# Dùng nginx:1.29-alpine (OpenSSL 3.5.6+) - 1.27-alpine có libcrypto3/libssl3
#    3.3.3-r0 dính CVE-2026-31789 (CRITICAL) → CD image scan fail.
FROM nginx:1.29-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]
