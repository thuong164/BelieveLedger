# BelieveLedger

Nền tảng tài chính số kết nối Hộ kinh doanh, Ngân hàng và Cơ quan Thuế.

## Cấu trúc dự án

```
SoTinAI/
├── backend/     # FastAPI + SQLAlchemy Async + Pydantic v2 (SQLite / PostgreSQL / Supabase)
├── frontend/    # Vite + React 19 + TypeScript + Tailwind CSS v4 + GSAP
├── infra/       # Hạ tầng 2 phân hệ (stage_dev: Zero-Docker; stage_production: Docker Compose & K8s)
└── docs/        # Tài liệu kiến trúc, đề án UI/UX, đề án dự thi & đặc tả kỹ thuật
```

## Chạy nhanh môi trường phát triển (Stage Dev — Zero-Docker)

Phân hệ phát triển cục bộ không yêu cầu Docker Engine, kết nối trực tiếp cơ sở dữ liệu Supabase Cloud:

```bash
# Trên Linux / WSL2:
cd infra/stage_dev
./dev.sh              # Khởi động Backend (cổng 8000) và Frontend (cổng 5173)

# Trên Windows PowerShell:
cd infra/stage_dev
.\dev.ps1
```

- **Frontend Dev (Vite HMR):** http://localhost:5173
- **API Docs (Swagger UI):** http://localhost:8000/docs
- **API Health Check:** http://localhost:8000/api/v1/health

*(Hướng dẫn triển khai Production qua Docker Compose / Nginx Gateway / MinIO xem tại [`infra/README.md`](infra/README.md)).*

## Chạy native thủ công từng service

### Backend (Python 3.12):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Windows (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env        # Cấu hình DATABASE_URL trỏ tới Supabase Cloud
uvicorn app.main:app --reload --port 8000
```

### Frontend (pnpm 9):

```bash
cd frontend
pnpm install
pnpm dev
```

UI: http://localhost:5173

## Tính năng hệ thống

Theo đặc tả kỹ thuật tại [`docs/tech/tech.md`](docs/tech/tech.md) và [`docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`](docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md):

- **Core 1 (Data Engine)** — Thu thập đa nguồn (sao kê bank, POS, HĐĐT XML, TMĐT), chuẩn hóa, phân loại giao dịch (Rule Engine), Data Trust Score, phát hiện giao dịch đột biến Robust MAD.
- **Core 2 (Fintech & Compliance Services)** — Dashboard dòng tiền, dự báo dòng tiền 7/30/90 ngày, Financial Health Score (FHS 5 trụ cột), Credit Passport chuẩn hóa, kiểm định độ nhạy kịch bản trả nợ (Stress-Test Basel III), Consent Sharing Hub (Open API Thông tư 64/2024/TT-NHNN và Luật 91/2025/QH15).
- **Phân luồng Sổ sách Thuế (Thông tư 152/2025/TT-BTC & Nghị định 141/2026/NĐ-CP)**:
  * **Mẫu S1a-HKD**: Sổ chi tiết doanh thu cho hộ có doanh thu $\le 1$ tỷ đồng/năm (diện miễn thuế GTGT & TNCN).
  * **Mẫu S2a-HKD**: Sổ doanh thu và tính thuế GTGT & TNCN theo tỷ lệ % doanh thu cho hộ có doanh thu $> 1$ tỷ đồng/năm theo 4 nhóm ngành Phụ lục I Thông tư 40/2021/TT-BTC.
- **Cổng Ngân hàng** — Tiếp nhận hồ sơ qua Scoped Consent, thẩm định năng lực trả nợ điện tử (Digital Underwriting Memo 1 trang), phân tích rủi ro DSCR/FCFDS.
- **Cổng Thuế** — Giám sát sổ S1a/S2a, mức độ sẵn sàng kê khai (Tax Readiness Score), báo cáo phân tích vĩ mô ẩn danh K-Anonymity ($K \ge 5$).
- **Quản trị hệ thống (Admin)** — Kiểm toán toàn vẹn cây Merkle RFC 6962, nhật ký kiểm toán ATTT cấp 3 (Thông tư 50/2024/TT-NHNN).

## Vai trò & Hệ thống 8 Tài khoản Demo 1-Click

- **Đăng ký tài khoản công khai** chỉ cho phép vai trò **Hộ Kinh Doanh** (`hkd`) — các vai trò `bank`, `tax`, `admin` được bảo vệ theo cơ chế RBAC phân quyền nhiều lớp (Defense-in-Depth).
- **Hệ thống 8 Demo Personas** phục vụ trải nghiệm đa chiều (tự động seed lúc khởi tạo, idempotent — tắt bằng `SEED_DEMO_DATA=false`):

| Phân hệ (Tab) | Email Đăng Nhập | Mật Khẩu | Tên Đơn Vị / Vai Trò | Đặc Thù Dữ Liệu & Nghiệp Vụ Thực Chứng |
| :--- | :--- | :---: | :--- | :--- |
| **Hộ Kinh Doanh** | `demo-hkd@believeledger.vn` | `password123` | Hộ KD Cà Phê Xanh | F&B • Dòng tiền âm (-738 triệu), FHS 30 Hạng D (Báo động), demo Cảnh báo sớm & Tái cơ cấu |
| **Hộ Kinh Doanh** | `demo-hkd2@believeledger.vn` | `password123` | Hộ KD Nông Sản Tây Nguyên | Nông sản • Doanh thu > 1 tỷ, kê khai Mẫu S2a-HKD (Nhóm 1 TT 40 1.5%) |
| **Hộ Kinh Doanh** | `demo-hkd3@believeledger.vn` | `password123` | Hộ KD Thời Trang Hà Thành | Bán lẻ • Đa kênh Shopee + KiotViet + VCB, kiểm định luật Benford chữ số |
| **Ngân Hàng** | `demo-vcb@believeledger.vn` | `password123` | Vietcombank SME | Cán bộ Tín dụng • Thẩm định hạn mức tín dụng theo Luật Các TCTD 2024 |
| **Ngân Hàng** | `demo-bidv@believeledger.vn` | `password123` | BIDV SME Banking | Cán bộ Tín dụng • Tài trợ chuỗi cung ứng nông sản & bảo lãnh lưu động |
| **Ngân Hàng** | `demo-vietin@believeledger.vn` | `password123` | VietinBank SME | Cán bộ Chấm điểm • Chấm điểm rủi ro tự động qua Open API TT 64/2024 |
| **Quản Lý & Thuế** | `demo-tax@believeledger.vn` | `password123` | Chi Cục Thuế (Demo) | Cán bộ Thuế • Giám sát Mẫu S1a/S2a khi bỏ thuế khoán, K-Anonymity $K \ge 5$ |
| **Quản Lý & Thuế** | `demo-admin@believeledger.vn` | `password123` | BelieveLedger Admin | Quản trị viên • Kiểm toán cây Merkle, nhật ký bảo mật an toàn cấp 3 TT 50 |

Dữ liệu giao dịch demo hiệu chuẩn từ dữ liệu thật công khai — nguồn và giấy phép tại [`backend/sample-data/PROVENANCE.md`](backend/sample-data/PROVENANCE.md).

## Kiểm Thử & CI/CD

Toàn bộ hệ thống được bảo vệ bởi mạng lưới kiểm thử tự động đa tầng:
- **Frontend Unit & Component Tests:** 77/77 tests passed across 13 test files (`pnpm test` trong 4.66s, Vitest 5.0).
- **Frontend Production Build:** `tsc -b && vite build` hoàn thành với 0 errors, 0 warnings.
- **Backend Test Suite:** 126 tests passed across 20 modules (`pytest tests/ -q` trong ~36s), bao gồm 15 bài kiểm thử hồi quy trọng yếu (RBAC, Gate 1 tỷ, Basel III DSCR, Open API 180 ngày).
- **CI Coverage Gate:** Quy định tại `.github/workflows/ci.yml` (`overall ≥ 70%, analytics ≥ 68%`).

## Tài liệu

- [`backend/README.md`](backend/README.md) — Tài liệu kỹ thuật API backend
- [`frontend/README.md`](frontend/README.md) — Tài liệu kỹ thuật giao diện frontend
- [`infra/README.md`](infra/README.md) — Kiến trúc hạ tầng Stage Dev & Production
- [`docs/tech/tech.md`](docs/tech/tech.md) — Đặc tả sản phẩm & kiến trúc hệ thống
- [`docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`](docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md) — Kim chỉ nam pháp lý thực định 2026
- [`docs/tech/TAI_LIEU_KY_THUAT_BELIEVELEDGER.typ`](docs/tech/TAI_LIEU_KY_THUAT_BELIEVELEDGER.typ) — Báo cáo đặc tả kỹ thuật IEEE nộp Ban Giám khảo
