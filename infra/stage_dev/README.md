# BelieveLedger — Stage Dev (Zero-Docker Development Environment)

Mô hình phát triển cục bộ: **Zero-Docker** trên máy trạm, backend/frontend chạy native với hot-reload, kết nối trực tiếp **Supabase Cloud (PostgreSQL)** qua `backend/.env`.

---

## 1. Thành Phần Kiến Trúc & Cổng Kết Nối

| Thành Phần | Cơ Chế Thực Thi | Port (Localhost) | Mô Tả |
| :--- | :--- | :--- | :--- |
| **Database** | Supabase Cloud | 5432 / 6543 | PostgreSQL qua Transaction Pooler (`DATABASE_URL` trong `backend/.env`) |
| **Storage** | Local fallback | — | Không chạy MinIO ở dev — file upload lưu tại `backend/storage/<uuid>/` (xem `MinioService` trong `services.py`) |
| **Backend** | Native Python / Uvicorn | `127.0.0.1:8000` | FastAPI `--reload`, auto migrations & seeding chạy nền khi start |
| **Frontend** | Native Node.js / Vite | `127.0.0.1:5173` | React 19 + Tailwind CSS với HMR |

---

## 2. Hướng Dẫn Vận Hành (Bộ Lệnh CLI `./dev.sh` hoặc `./dev.ps1`)

Mọi thao tác phát triển cục bộ được thống nhất qua script [`infra/stage_dev/dev.sh`](dev.sh) (Linux/WSL2) hoặc [`infra/stage_dev/dev.ps1`](dev.ps1) (Windows PowerShell):

```bash
cd infra/stage_dev

./dev.sh          # Khởi động Backend (FastAPI) + Frontend (React Vite) kết nối Supabase Cloud
./dev.sh status   # Kiểm tra trạng thái các tiến trình dev và cổng mạng
./dev.sh logs     # Xem live logs (.logs/backend.log, backend.err.log, frontend.log)
./dev.sh down     # Dừng an toàn toàn bộ ứng dụng dev
./dev.sh clean    # Xóa sạch logs và quét sạch tiến trình zombie
```

> **Cơ Chế Quản Lý Vòng Đời:** Khi nhấn `Ctrl + C`, script bắt tín hiệu, dừng backend/frontend và giải phóng cổng `8000`, `5173` để không còn tiến trình zombie.

---

## 3. Truy Cập Dịch Vụ

- **Frontend Dev (Vite HMR):** `http://localhost:5173`
- **Backend API Swagger Docs:** `http://localhost:8000/docs`
- **Backend Health Check:** `http://localhost:8000/api/v1/health`
- **Supabase Dashboard:** Truy cập qua trình duyệt tại dự án Supabase của bạn.
