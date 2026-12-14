# BelieveLedger — Infrastructure & Deployment Architecture

Hạ tầng triển khai của BelieveLedger được tổ chức thành 2 phân hệ theo vòng đời phát triển:

---

## 1. Cấu Trúc Phân Hệ Hạ Tầng

```
infra/
├── README.md                          # Tài liệu tổng quan kiến trúc (file này)
├── stage_dev/                         # [LOCAL DEV] Chạy native (không Docker), DB trên Supabase Cloud
│   ├── README.md                      # Hướng dẫn chi tiết chạy dev stack
│   ├── dev.sh                         # Supervisor cho Linux/WSL2 (start, status, logs, down, clean)
│   ├── dev.ps1                        # Supervisor tương đương cho Windows PowerShell
│   └── .logs/                         # Log runtime của backend/frontend (sinh khi chạy dev)
└── stage_production/                  # [SELF-HOSTED PRODUCTION]
    ├── README.md                      # Hướng dẫn vận hành, sao lưu & phục hồi sự cố
    ├── docker-compose.prod.yml        # Stack VPS: Nginx Gateway, Backend multi-worker, Postgres 17, MinIO
    ├── .env.production.example        # Mẫu biến môi trường cho production
    ├── nginx/
    │   └── default.conf               # Nginx Gateway (rate-limiting, security headers; TLS do hạ tầng phía trước đảm nhận)
    ├── scripts/
    │   ├── backup_db.sh               # Sao lưu DB, nén gzip, mã hóa AES-256-CBC (openssl)
    │   └── restore_db.sh              # Khôi phục dữ liệu từ bản sao lưu mã hóa
    └── k8s/                           # Manifest Kubernetes (tham khảo — xem lưu ý trong stage_production/README.md)
        ├── namespace.yaml             # Namespace believeledger
        ├── configmap.yaml             # Cấu hình runtime
        ├── secrets.example.yaml       # Template Secret
        ├── backend-deployment.yaml    # FastAPI Backend (Probes, Resource limits)
        ├── frontend-deployment.yaml   # Nginx Frontend SPA
        ├── hpa.yaml                   # Horizontal Pod Autoscaler (Scale theo CPU/Memory)
        ├── ingress.yaml               # Ingress Controller TLS Termination
        └── network-policy.yaml        # Network isolation cho DB Pod
```

---

## 2. Hướng Dẫn Nhanh

### A. Phát triển cục bộ (Local Development)
Yêu cầu: `backend/.env` (copy từ `backend/.env.example`) với `DATABASE_URL` trỏ tới Supabase Cloud.
Xem chi tiết tại [`infra/stage_dev/README.md`](stage_dev/README.md):
```bash
cd infra/stage_dev
./dev.sh              # Khởi chạy backend (FastAPI) + frontend (Vite) — Windows: .\dev.ps1
./dev.sh status       # Kiểm tra cổng 8000/5173
./dev.sh logs         # Xem live logs (.logs/)
./dev.sh down         # Dừng stack
./dev.sh clean        # Xóa log & quét tiến trình zombie
```

### B. Vận hành Production Self-Hosted
Xem chi tiết tại [`infra/stage_production/README.md`](stage_production/README.md):
- **VPS / Dedicated Server:** Sử dụng `stage_production/docker-compose.prod.yml`
- **Cụm Kubernetes:** Sử dụng các manifest trong `stage_production/k8s/` (chưa đầy đủ manifest cho PostgreSQL/MinIO — xem README)
