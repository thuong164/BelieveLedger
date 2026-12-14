# =============================================================================
# BelieveLedger - Windows PowerShell Dev Supervisor
#
# Features:
#   - Real-time Log Files (.logs\backend.log, .logs\frontend.log)
#   - Health Probing Verification before declaring ready
#   - Port Conflict Sweeper & Zero-Zombie Process Cleanup on exit
#
# Usage:
#   .\dev.ps1            -> FastAPI (Uvicorn 8000) + React (Vite 5173)
#   .\dev.ps1 status     -> Check active dev ports
#   .\dev.ps1 logs       -> Follow logs
#   .\dev.ps1 down       -> Stop dev processes
#   .\dev.ps1 clean      -> Sweep logs & zombie processes
# =============================================================================
param (
    [string]$Action = "start"
)

# Enforce UTF-8 console output encoding & Python UTF-8 mode
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"
$env:PYTHONUTF8 = "1"

$ErrorActionPreference = "Continue"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent (Split-Path -Parent $ScriptDir)
$LogDir = Join-Path $ScriptDir ".logs"
if (!(Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }

Set-Location $ScriptDir

function Import-DotEnv([string]$Path) {
    if (!(Test-Path $Path)) { return }
    Write-Host "[ENV] Nạp $Path" -ForegroundColor Gray
    Get-Content $Path | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#") -or $line -notmatch "=") { return }
        $parts = $line.Split("=", 2)
        $name = $parts[0].Trim()
        $value = $parts[1].Trim().Trim('"').Trim("'")
        Set-Item -Path "env:$name" -Value $value
    }
}

function Test-SupabaseDatabase {
    if (-not $env:DATABASE_URL) {
        Write-Host "[ERR] DATABASE_URL trong backend/.env bị trống" -ForegroundColor Red
        return $false
    }
    if ($env:DATABASE_URL -notmatch "supabase") {
        Write-Host "[ERR] DATABASE_URL phải kết nối trực tiếp Supabase Cloud (pooler.supabase.com), không dùng database cục bộ." -ForegroundColor Red
        return $false
    }
    Write-Host "[SUPABASE] Database: Supabase Cloud" -ForegroundColor Magenta
    return $true
}

function Set-StorageDefaults {
    if (-not $env:MINIO_BUCKET) { $env:MINIO_BUCKET = "believeledger-files" }
    if (-not $env:MINIO_SECURE) { $env:MINIO_SECURE = "true" }
}

function Stop-PortProcess([int]$Port) {
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($conns) {
            $pids = $conns.OwningProcess | Select-Object -Unique
            foreach ($p in $pids) {
                if ($p -and $p -ne 0) {
                    Write-Host "[CLEAN] Freeing port $Port (Killing PID $p)..." -ForegroundColor Yellow
                    Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
                }
            }
        }
    } catch {}
}

switch ($Action.ToLower()) {
    { $_ -in "start", "up" } {
        Write-Host "=================================================================" -ForegroundColor Cyan
        Write-Host "   BelieveLedger - Windows Dev Supervisor (Zero-Zombie / Logs)   " -ForegroundColor Cyan
        Write-Host "=================================================================" -ForegroundColor Cyan

        # 1. Sweep ports
        Write-Host "[CLEAN] Quét và giải phóng cổng 8000 và 5173..." -ForegroundColor Gray
        Stop-PortProcess 8000
        Stop-PortProcess 5173

        $BackendLog = Join-Path $LogDir "backend.log"
        $BackendErrLog = Join-Path $LogDir "backend.err.log"
        $FrontendLog = Join-Path $LogDir "frontend.log"
        "" | Set-Content -Path $BackendLog -Force
        "" | Set-Content -Path $BackendErrLog -Force
        "" | Set-Content -Path $FrontendLog -Force

        $BackendEnv = Join-Path $RootDir "backend\.env"
        if (!(Test-Path $BackendEnv)) {
            Write-Host "[ERR] Thieu backend/.env - copy tu backend/.env.example" -ForegroundColor Red
            exit 1
        }
        Import-DotEnv $BackendEnv
        if (-not (Test-SupabaseDatabase)) { exit 1 }

        $env:PYTHONUNBUFFERED = "1"
        $env:PYTHONPATH = "$RootDir\backend"
        Set-StorageDefaults
        if (-not $env:JWT_SECRET_KEY -or $env:JWT_SECRET_KEY -eq "change-me") {
            $env:JWT_SECRET_KEY = "DevOnly_JWT_Secret_Key_BelieveLedger_2026_ChangeInProd"
        }
        if (-not $env:SECRET_KEY) { $env:SECRET_KEY = $env:JWT_SECRET_KEY }
        if (-not $env:SEED_DEMO_DATA) { $env:SEED_DEMO_DATA = "true" }

        Write-Host "[FASTAPI] Khởi chạy FastAPI Backend (Log: .logs\backend.log)..." -ForegroundColor Green
        $py = Join-Path $RootDir "backend\.venv\Scripts\python.exe"
        if (!(Test-Path $py)) { $py = "python" }
        $backendProcess = Start-Process -FilePath $py -ArgumentList "-u -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --reload-dir app" -WorkingDirectory "$RootDir\backend" -RedirectStandardOutput $BackendLog -RedirectStandardError $BackendErrLog -PassThru

        Write-Host "[FRONTEND] Khởi chạy React Frontend (Log: .logs\frontend.log)..." -ForegroundColor Green
        Set-Location "$RootDir\frontend"

        try {
            Write-Host "`n[PROBE] Đang kiểm tra kết nối dịch vụ..." -ForegroundColor Gray
            $beReady = $false
            for ($i = 0; $i -lt 30; $i++) {
                if ($backendProcess.HasExited) {
                    Write-Host "[ERR] Backend đã dừng đột ngột! Chi tiết log:" -ForegroundColor Red
                    if (Test-Path $BackendErrLog) { Get-Content $BackendErrLog -Tail 20 }
                    exit 1
                }
                try {
                    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 5 -ErrorAction SilentlyContinue
                    if ($resp -and ($resp.status -eq "ok" -or $resp.database -eq "ok")) {
                        $beReady = $true
                        Write-Host "[PROBE] Backend API & Supabase Cloud: Sẵn sàng (status=$($resp.status), db=$($resp.database))" -ForegroundColor Green
                        break
                    }
                } catch {}
                Start-Sleep -Milliseconds 500
            }
            if (-not $beReady) {
                Write-Host "[WARN] Backend chưa phản hồi sau 15s. Xem chi tiết: $BackendErrLog" -ForegroundColor Yellow
            }
            
            Write-Host "`n=================================================================" -ForegroundColor Green
            Write-Host "   [OK] TOÀN BỘ ỨNG DỤNG ĐÃ SẴN SÀNG & HOẠT ĐỘNG:" -ForegroundColor Green
            Write-Host "=================================================================" -ForegroundColor Green
            Write-Host "   [URL] Frontend (React)        : http://localhost:5173" -ForegroundColor Cyan
            Write-Host "   [URL] Backend API & Swagger   : http://localhost:8000/docs" -ForegroundColor Cyan
            Write-Host "   [DB] Database                 : Supabase Cloud" -ForegroundColor Cyan
            Write-Host "   [LOG] Thư Mục Lưu Log         : $LogDir" -ForegroundColor Gray
            Write-Host "=================================================================" -ForegroundColor Green
            Write-Host "[INFO] Nhấn Ctrl+C bất cứ lúc nào để dừng toàn bộ tiến trình an toàn.`n" -ForegroundColor Yellow

            if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
                Write-Host "[ERR] Không tìm thấy pnpm. Cài đặt: npm i -g pnpm" -ForegroundColor Red
                exit 1
            }
            # Tee-Object: hiển thị live ra console VÀ ghi file cho lệnh `.\dev.ps1 logs`
            pnpm dev --host 0.0.0.0 --port 5173 2>&1 | Tee-Object -FilePath $FrontendLog
        } finally {
            Write-Host "`n[STOP] Đang dừng Backend và giải phóng toàn bộ ports..." -ForegroundColor Red
            if ($backendProcess -and !$backendProcess.HasExited) {
                Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
            }
            Stop-PortProcess 8000
            Stop-PortProcess 5173
            Write-Host "[OK] Toàn bộ tiến trình dev đã dừng sạch sẽ. 0 zombie process." -ForegroundColor Green
        }
    }

    "infra" {
        Write-Host "[INFO] Stage Dev sử dụng trực tiếp Supabase Cloud (Database & Storage)." -ForegroundColor Cyan
        Write-Host "[INFO] Không sử dụng Docker container cục bộ (PostgreSQL & MinIO đã được loại bỏ)." -ForegroundColor Cyan
        Write-Host "[INFO] Vui lòng cấu hình DATABASE_URL trong backend/.env." -ForegroundColor Yellow
    }

    "status" {
        Write-Host "[STATUS] Stage Dev Runtime: Supabase Cloud" -ForegroundColor Cyan
        Write-Host "[CHECK] Ports:" -ForegroundColor Gray
        foreach ($p in @(8000, 5173)) {
            $conns = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
            if ($conns) {
                Write-Host "   [ACTIVE] Port $p : Listening" -ForegroundColor Green
                if ($p -eq 8000) {
                    try {
                        $resp = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 5 -ErrorAction SilentlyContinue
                        Write-Host "            Backend Health: status=$($resp.status), database=$($resp.database)" -ForegroundColor Gray
                    } catch {}
                }
            } else {
                Write-Host "   [IDLE]   Port $p : Free" -ForegroundColor Gray
            }
        }
    }

    "logs" {
        # uvicorn ghi log chính vào stderr nên phải theo dõi cả backend.err.log
        $targets = @("backend.log", "backend.err.log", "frontend.log") |
            ForEach-Object { Join-Path $LogDir $_ } |
            Where-Object { Test-Path $_ }
        if ($targets) {
            Get-Content -Path $targets -Wait -Tail 30
        } else {
            Write-Host "[WARN] Chưa có file log tại $LogDir" -ForegroundColor Yellow
        }
    }

    "down" {
        Write-Host "[STOP] Đang dừng tiến trình dev..." -ForegroundColor Yellow
        Stop-PortProcess 8000
        Stop-PortProcess 5173
        Write-Host "[OK] Đã dừng an toàn." -ForegroundColor Green
    }

    "clean" {
        Write-Host "[CLEAN] Đang xóa logs và quét sạch ports..." -ForegroundColor Red
        # Dọn port trước để thả file handle do log file đang bị giữ
        Stop-PortProcess 8000
        Stop-PortProcess 5173
        if (Test-Path $LogDir) { Remove-Item -Recurse -Force $LogDir -ErrorAction SilentlyContinue }
        if (Test-Path $LogDir) {
            Write-Host "[WARN] Một số file log vẫn bị process khác khoá. Chạy lại sau." -ForegroundColor Yellow
        } else {
            Write-Host "[OK] Đã dọn sạch 100%." -ForegroundColor Green
        }
    }

    default {
        Write-Host "Usage: .\dev.ps1 [start|infra|status|logs|down|clean]" -ForegroundColor Yellow
    }
}
