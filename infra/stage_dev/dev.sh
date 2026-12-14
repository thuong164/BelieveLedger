#!/usr/bin/env bash
# =============================================================================
# BelieveLedger — Unified Dev Environment & Process Supervisor
#
# Features:
#   - Automatic Runtime Detection (WSL2 / Linux / Windows Interop)
#   - Real-time Log Streaming & File Logging (.logs/backend.log, .logs/frontend.log)
#   - Automatic Health Probe Verification (< 10s timeout)
#   - Zero-Zombie Process Cleanup on Ctrl+C (POSIX Signal Trap)
# =============================================================================
set -euo pipefail

# Enforce UTF-8 across subshells & Python
export LANG="${LANG:-C.UTF-8}"
export LC_ALL="${LC_ALL:-C.UTF-8}"
export PYTHONIOENCODING="utf-8"
export PYTHONUTF8="1"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
LOG_DIR="$SCRIPT_DIR/.logs"
mkdir -p "$LOG_DIR"

host_path() {
  local path="$1"
  if command -v wslpath >/dev/null 2>&1; then
    wslpath -w "$path"
  elif command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$path"
  else
    echo "$path"
  fi
}

# ── 1. Smart Port Sweeper (Linux + Windows Interop) ───────────────────────────
kill_port_zombies() {
  local port="$1"
  if command -v fuser >/dev/null 2>&1; then
    fuser -k "${port}/tcp" >/dev/null 2>&1 || true
  elif command -v lsof >/dev/null 2>&1; then
    local pids
    pids=$(lsof -ti tcp:"${port}" 2>/dev/null || true)
    if [ -n "$pids" ]; then
      echo "$pids" | xargs -r kill -9 >/dev/null 2>&1 || true
    fi
  fi
  if command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -NonInteractive -Command \
      "& { try { Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id \$_.OwningProcess -Force -ErrorAction SilentlyContinue } } catch {} }" >/dev/null 2>&1 || true
  fi
}

# ── 2. Smart Runtime Detection ────────────────────────────────────────────────
detect_python() {
  local linux_venv="$ROOT_DIR/backend/.venv/bin/python"
  local windows_venv="$ROOT_DIR/backend/.venv/Scripts/python.exe"
  if [ -x "$linux_venv" ] && "$linux_venv" -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "$linux_venv"
  elif [ -f "$windows_venv" ] && "$windows_venv" -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "$windows_venv"
  elif python3 -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "python3"
  elif command -v python.exe >/dev/null 2>&1 && python.exe -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "python.exe"
  elif command -v py.exe >/dev/null 2>&1 && py.exe -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "py.exe"
  elif command -v python >/dev/null 2>&1 && python -c "import uvicorn, sqlalchemy" >/dev/null 2>&1; then
    echo "python"
  else
    echo "NONE"
  fi
}

detect_pnpm() {
  if command -v pnpm >/dev/null 2>&1 && node -v >/dev/null 2>&1; then
    echo "pnpm"
  elif command -v npm >/dev/null 2>&1 && { command -v node >/dev/null 2>&1 || command -v node.exe >/dev/null 2>&1; }; then
    echo "npm"
  elif command -v cmd.exe >/dev/null 2>&1 && cmd.exe /c "pnpm --version" >/dev/null 2>&1; then
    echo "cmd_pnpm"
  elif command -v powershell.exe >/dev/null 2>&1 && powershell.exe -NoProfile -Command "pnpm --version" >/dev/null 2>&1; then
    echo "ps_pnpm"
  else
    echo "NONE"
  fi
}

http_ok() {
  local url="$1"
  curl --connect-timeout 1 --max-time 2 -s -f "$url" >/dev/null 2>&1 || \
    { command -v curl.exe >/dev/null 2>&1 && curl.exe --connect-timeout 1 --max-time 2 -s -f "$url" >/dev/null 2>&1; }
}

load_backend_env() {
  local env_file="$ROOT_DIR/backend/.env"
  if [ ! -f "$env_file" ]; then
    echo "[ERR] Thiếu backend/.env — copy từ backend/.env.example và điền DATABASE_URL Supabase." >&2
    exit 1
  fi
  echo "[ENV] Nạp biến môi trường từ backend/.env"
  set -a
  # shellcheck disable=SC1090
  . "$env_file"
  set +a
}

require_supabase_database() {
  if [ -z "${DATABASE_URL:-}" ]; then
    echo "[ERR] DATABASE_URL trống trong backend/.env" >&2
    exit 1
  fi
  if [[ ! "${DATABASE_URL}" == *supabase* ]]; then
    echo "[ERR] DATABASE_URL phải kết nối trực tiếp Supabase Cloud (pooler.supabase.com), không dùng database cục bộ." >&2
    exit 1
  fi
  echo "[SUPABASE] Database: Supabase Cloud"
}

apply_storage_defaults() {
  # Môi trường Stage Dev kết nối trực tiếp Supabase Cloud Storage
  export MINIO_ENDPOINT="${MINIO_ENDPOINT:-}"
  export MINIO_ACCESS_KEY="${MINIO_ACCESS_KEY:-}"
  export MINIO_SECRET_KEY="${MINIO_SECRET_KEY:-}"
  export MINIO_BUCKET="${MINIO_BUCKET:-believeledger-files}"
  export MINIO_SECURE="${MINIO_SECURE:-true}"
}
configure_storage() { apply_storage_defaults; }


apply_auth_defaults() {
  if [ -z "${JWT_SECRET_KEY:-}" ] || [ "${JWT_SECRET_KEY}" = "change-me" ]; then
    export JWT_SECRET_KEY="DevOnly_JWT_Secret_Key_BelieveLedger_2026_ChangeInProd"
  fi
  export SECRET_KEY="${SECRET_KEY:-$JWT_SECRET_KEY}"
  export SEED_DEMO_DATA="${SEED_DEMO_DATA:-true}"
  export DEBUG="${DEBUG:-true}"
}

start_full_dev() {
  echo "================================================================="
  echo "   BelieveLedger — Unified Dev Supervisor (Zero-Zombie / Logs)   "
  echo "================================================================="

  load_backend_env
  require_supabase_database

  PY_BIN=$(detect_python)
  PNPM_MODE=$(detect_pnpm)

  if [ "$PY_BIN" = "NONE" ]; then
    echo "[ERR] Lỗi: Không tìm thấy Python với thư viện 'uvicorn'."
    echo "      Vui lòng cài đặt: pip install -r backend/requirements.txt"
    exit 1
  fi

  if [ "$PNPM_MODE" = "NONE" ]; then
    echo "[ERR] Lỗi: Không tìm thấy Node.js / pnpm."
    echo "      Vui lòng cài đặt Node.js và pnpm (npm i -g pnpm)."
    exit 1
  fi

  BACKEND_LOG="$LOG_DIR/backend.log"
  FRONTEND_LOG="$LOG_DIR/frontend.log"
  : > "$BACKEND_LOG"
  : > "$FRONTEND_LOG"

  cleanup() {
    echo ""
    echo "[STOP] Đang dừng toàn bộ Backend, Frontend và giải phóng ports..."
    jobs -p | xargs -r kill -15 >/dev/null 2>&1 || true
    sleep 0.5
    jobs -p | xargs -r kill -9 >/dev/null 2>&1 || true
    kill_port_zombies 8000
    kill_port_zombies 5173
    echo "[OK] Toàn bộ tiến trình dev đã dừng sạch sẽ. 0 zombie process."
  }
  trap cleanup EXIT INT TERM

  # 1. Sweep ports
  echo "[CLEAN] Quét và giải phóng cổng 8000 và 5173..."
  kill_port_zombies 8000
  kill_port_zombies 5173

  # 2. Launch Backend with logging (Zero-Docker, kết nối Supabase Cloud)
  echo "[FASTAPI] Khởi chạy FastAPI Backend (Log: .logs/backend.log)..."
  (
    cd "$ROOT_DIR/backend"
    export PYTHONUNBUFFERED="1"
    apply_storage_defaults
    apply_auth_defaults

    if [[ "$PY_BIN" == *.exe ]]; then
      WIN_BACKEND_DIR=$(host_path "$ROOT_DIR/backend")
      export PYTHONPATH="$WIN_BACKEND_DIR"
      # WSL only forwards explicitly listed variables to Windows executables.
      # Without this, python.exe inherits machine-wide Windows values and skips
      # all dev overrides above (including DATABASE_URL and DEBUG).
      export WSLENV="${WSLENV:+$WSLENV:}PYTHONUNBUFFERED:PYTHONPATH:DATABASE_URL:MINIO_ENDPOINT:MINIO_ACCESS_KEY:MINIO_SECRET_KEY:MINIO_BUCKET:MINIO_SECURE:JWT_SECRET_KEY:SECRET_KEY:SEED_DEMO_DATA:DEBUG:CORS_ORIGINS"
      exec "$PY_BIN" -u -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app
    else
      export PYTHONPATH="$ROOT_DIR/backend"
      exec "$PY_BIN" -u -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app
    fi
  ) > "$BACKEND_LOG" 2>&1 &
  BACKEND_PID=$!

  # 4. Launch Frontend with logging
  echo "[FRONTEND] Khởi chạy React Frontend (Log: .logs/frontend.log)..."
  (
    cd "$ROOT_DIR/frontend"
    VITE_ENTRY="$ROOT_DIR/frontend/node_modules/vite/bin/vite.js"
    if [ -f "$VITE_ENTRY" ] && command -v node >/dev/null 2>&1; then
      # Track the actual server process instead of a package-manager wrapper.
      exec node "$VITE_ENTRY" --host 0.0.0.0 --port 5173
    elif [ -f "$VITE_ENTRY" ] && command -v node.exe >/dev/null 2>&1; then
      WIN_VITE_ENTRY=$(host_path "$VITE_ENTRY")
      exec node.exe "$WIN_VITE_ENTRY" --host 0.0.0.0 --port 5173
    elif [ "$PNPM_MODE" = "pnpm" ]; then
      exec pnpm dev --host 0.0.0.0 --port 5173
    elif [ "$PNPM_MODE" = "npm" ]; then
      exec npm run dev -- --host 0.0.0.0 --port 5173
    elif [ "$PNPM_MODE" = "cmd_pnpm" ]; then
      exec cmd.exe /c "pnpm dev --host 0.0.0.0 --port 5173"
    elif [ "$PNPM_MODE" = "ps_pnpm" ]; then
      exec powershell.exe -Command "pnpm dev --host 0.0.0.0 --port 5173"
    else
      echo "[ERR] Không tìm thấy Vite/node/pnpm để khởi chạy frontend. Chạy 'pnpm install' trước." >&2
      exit 1
    fi
  ) > "$FRONTEND_LOG" 2>&1 &
  FRONTEND_PID=$!

  # 5. Active Health Probe Check
  echo "[PROBE] Đang kiểm tra kết nối dịch vụ..."
  BE_READY=0
  FE_READY=0

  for i in $(seq 1 20); do
    if [ $BE_READY -eq 0 ]; then
      if http_ok http://127.0.0.1:8000/api/v1/health || http_ok http://localhost:8000/api/v1/health; then
        BE_READY=1
      fi
    fi
    if [ $FE_READY -eq 0 ]; then
      if http_ok http://127.0.0.1:5173 || http_ok http://localhost:5173; then
        FE_READY=1
      fi
    fi
    if [ $BE_READY -eq 1 ] && [ $FE_READY -eq 1 ]; then
      break
    fi
    # Check if a process died prematurely
    if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
      echo "[ERR] Backend đã dừng đột ngột! Chi tiết lỗi từ $BACKEND_LOG:"
      cat "$BACKEND_LOG"
      exit 1
    fi
    if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
      echo "[ERR] Frontend đã dừng đột ngột! Chi tiết lỗi từ $FRONTEND_LOG:"
      cat "$FRONTEND_LOG"
      exit 1
    fi
    sleep 0.5
  done

  if [ $BE_READY -ne 1 ] || [ $FE_READY -ne 1 ]; then
    echo "[ERR] Dịch vụ không sẵn sàng sau thời gian chờ (backend=$BE_READY, frontend=$FE_READY)."
    if [ $BE_READY -ne 1 ]; then
      echo "[ERR] Backend log:"
      cat "$BACKEND_LOG"
    fi
    if [ $FE_READY -ne 1 ]; then
      echo "[ERR] Frontend log:"
      cat "$FRONTEND_LOG"
    fi
    exit 1
  fi

  echo ""
  echo "================================================================="
  echo "   [OK] TOÀN BỘ ỨNG DỤNG ĐÃ SẴN SÀNG & HOẠT ĐỘNG:"
  echo "================================================================="
  echo "   [URL] Frontend (React)        : http://localhost:5173"
  echo "   [URL] Backend API & Swagger   : http://localhost:8000/docs"
  echo "   [CLOUD] Database & Storage    : Supabase Cloud (backend/.env)"
  echo "   [LOG] Thư Mục Log             : $LOG_DIR"
  echo "================================================================="
  echo "[INFO] Nhấn Ctrl+C bất cứ lúc nào để dừng toàn bộ tiến trình an toàn."
  echo ""

  # Stream logs live with prefixes (bị cleanup kill qua jobs -p khi thoát)
  tail -f "$BACKEND_LOG" "$FRONTEND_LOG" &

  # Watchdog: thoát ngay khi một trong hai process chết, thay vì wait treo vô hạn
  while kill -0 "$BACKEND_PID" 2>/dev/null && kill -0 "$FRONTEND_PID" 2>/dev/null; do
    sleep 2
  done

  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo ""
    echo "[ERR] Backend đã dừng giữa chừng! 30 dòng cuối $BACKEND_LOG:"
    tail -n 30 "$BACKEND_LOG"
  fi
  if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
    echo ""
    echo "[ERR] Frontend đã dừng giữa chừng! 30 dòng cuối $FRONTEND_LOG:"
    tail -n 30 "$FRONTEND_LOG"
  fi
  exit 1
}

case "${1:-start}" in
  start|up)
    start_full_dev
    ;;

  infra)
    echo "[INFO] Stage Dev sử dụng trực tiếp Supabase Cloud (Database & Storage)."
    echo "[INFO] Không sử dụng Docker container cục bộ (PostgreSQL & MinIO đã được loại bỏ)."
    echo "[INFO] Vui lòng cấu hình DATABASE_URL trong backend/.env."
    ;;

  status)
    echo "[STATUS] Stage Dev Runtime:"
    echo "   Database: Supabase Cloud"
    echo ""
    echo "[CHECK] Dev Port Bindings:"
    for p in 8000 5173; do
      if nc -z 127.0.0.1 "$p" 2>/dev/null || timeout 1 bash -c "</dev/tcp/127.0.0.1/$p" 2>/dev/null; then
        echo "   [ACTIVE] Port $p : Listening"
      else
        echo "   [IDLE]   Port $p : Free"
      fi
    done
    ;;

  logs)
    if [ -f "$LOG_DIR/backend.log" ] && [ -f "$LOG_DIR/frontend.log" ]; then
      tail -f "$LOG_DIR/backend.log" "$LOG_DIR/frontend.log"
    else
      echo "[WARN] Chưa có file log tại $LOG_DIR"
    fi
    ;;

  down)
    echo "[STOP] Đang dừng toàn bộ tiến trình Dev..."
    kill_port_zombies 8000
    kill_port_zombies 5173
    echo "[OK] Đã dừng an toàn."
    ;;

  clean)
    echo "[CLEAN] Đang dọn sạch Logs và quét Zombie Processes..."
    rm -rf "$LOG_DIR"/*
    for p in 8000 5173; do
      kill_port_zombies "$p"
    done
    echo "[OK] Đã dọn sạch 100%."
    ;;

  *)
    echo "Usage: $0 [start|infra|status|logs|down|clean]" >&2
    exit 1
    ;;
esac
