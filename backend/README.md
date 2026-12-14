# BelieveLedger — Backend API

Backend FastAPI cho nền tảng **BelieveLedger**, triển khai đầy đủ pipeline dữ liệu (Core 1) và dịch vụ tài chính, sổ sách kế toán thuế, thẩm định tín dụng số (Core 2).

## Công nghệ

- **FastAPI** — REST API hiệu năng cao
- **PostgreSQL 17 / Supabase Cloud** — Cơ sở dữ liệu quan hệ
- **MinIO / Local Storage Fallback** — Lưu trữ chứng từ, sao kê, hóa đơn XML
- **SQLAlchemy 2.0 Async** — Async ORM
- **JWT & RBAC** — Xác thực và phân quyền đa tầng
- **Pydantic v2** — Data validation & serialization

## Vai trò người dùng (User Roles)

| Role | Mô tả nghiệp vụ | Cổng truy cập |
| :--- | :--- | :--- |
| `hkd` | Chủ hộ kinh doanh cá thể | `/dashboard`, `/passport`, `/s1a`, `/s2a`, `/consent` |
| `bank` | Cán bộ thẩm định tín dụng TCTD | `/bank`, `/bank/profiles/:id`, `/bank/risk` |
| `tax` | Cán bộ quản lý thuế | `/tax`, `/tax/reports`, `/tax/anonymous-stats` |
| `admin` | Quản trị viên hệ thống | `/admin` |

## Tính năng API

### Core 1 — Dữ liệu & Đối soát
- Data Ingestion đa nguồn: sao kê ngân hàng (CSV/XLSX), hóa đơn điện tử XML (chuẩn C14N), đơn hàng POS và sàn TMĐT.
- Chuẩn hóa & phân loại giao dịch (Rule Engine kết hợp NLP).
- Thuật toán đối soát tam giác $O(N)$ và phát hiện ngoại lai MAD thích ứng.
- Data Trust Score & xếp hạng 4 tầng dữ liệu (Tier 1A, 1B, 2, 3).
- Cây Merkle RFC 6962 tạo bằng chứng kiểm toán toàn vẹn dữ liệu SHA-256.

### Core 2 — Dịch vụ Tài chính & Tuân thủ Thể chế
- Dashboard dòng tiền, doanh thu, chi phí, giám sát ngưỡng 1 tỷ đồng (Nghị định 141/2026/NĐ-CP).
- Dự báo dòng tiền ARIMA proxy (7/30/90 ngày) với lưới điền khuyết Zero-imputed Grid.
- Cảnh báo nguy cơ thâm hụt tiền mặt & phát hiện giao dịch đột biến (Thông tư 27/2025/TT-NHNN).
- Financial Health Score (FHS) 5 trụ cột và Credit Passport chuẩn hóa.
- Kiểm định độ nhạy kịch bản trả nợ (Stress-Test chuẩn Basel III & DSCR).
- **Phân luồng Sổ kế toán thuế (Thông tư 152/2025/TT-BTC & Phụ lục I Thông tư 40/2021/TT-BTC)**:
  * Kết xuất Mẫu S1a-HKD (doanh thu miễn thuế $\le 1$ tỷ/năm): `/api/v1/s1a/export`, `/api/v1/tax/reports/s1a/export`.
  * Kết xuất Mẫu S2a-HKD (tính thuế % doanh thu $> 1$ tỷ/năm theo 4 nhóm ngành): `/api/v1/s2a/export`, `/api/v1/tax/reports/s2a/export`.
- Consent Sharing Hub: Quản lý ủy quyền chia sẻ dữ liệu Open API ngành ngân hàng (Thông tư 64/2024/TT-NHNN, thời hạn $\le 180$ ngày, thu hồi tức thì theo Luật 91/2025/QH15).
- Báo cáo phân tích vĩ mô ẩn danh K-Anonymity ($K \ge 5$) cho Cục Thuế.

## Cài đặt & Khởi chạy Native

> **Yêu cầu Python 3.12**

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env   # Điền DATABASE_URL trỏ tới PostgreSQL local hoặc Supabase Cloud
```

Chạy server dev:
```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API Base URL: `http://localhost:8000`
- Swagger UI Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/v1/health`

## Kiểm thử & Coverage

Mọi lệnh kiểm thử Python **phải chạy qua `.venv`** để bảo đảm tính nhất quán của môi trường:

```bash
# Chạy toàn bộ test suite (126 tests)
.venv/Scripts/python.exe -m pytest tests/ -q

# Chạy các test hồi quy & an ninh trọng yếu (15 tests)
.venv/Scripts/python.exe -m pytest tests/test_auth_rbac.py tests/test_tax_compliance_reports.py tests/test_consent_lifecycle.py -v

# Đo coverage kiểm thử (khớp cấu hình CI tại .github/workflows/ci.yml)
.venv/Scripts/python.exe -m pytest tests/ --cov=app --cov-report=term-missing --cov-fail-under=70
```

- **Môi trường Unit Test:** Chạy trên SQLite in-memory (`conftest.py`), thực thi tức thì không phụ thuộc hạ tầng bên ngoài.
- **CI GitHub Actions:** Chạy trên PostgreSQL 17 thật với coverage gate: `overall ≥ 70%, analytics ≥ 68%`.

## Hệ thống 8 Tài khoản Demo 1-Click

Cơ chế seed dữ liệu tự động (`backend/app/seed.py`) khởi tạo sẵn 8 personas demo hoàn chỉnh:

| Email | Mật khẩu | Vai trò | Phân hệ | Nghiệp vụ thực chứng |
| :--- | :---: | :---: | :---: | :--- |
| `demo-hkd@believeledger.vn` | `password123` | `hkd` | HKD | Hộ KD Cà Phê Xanh • Dòng tiền âm (-738M), FHS 30 Hạng D (Báo động) |
| `demo-hkd2@believeledger.vn` | `password123` | `hkd` | HKD | Hộ KD Nông Sản Tây Nguyên • Doanh thu > 1 tỷ, kê khai Mẫu S2a-HKD (Nhóm 1 TT 40 1.5%) |
| `demo-hkd3@believeledger.vn` | `password123` | `hkd` | HKD | Hộ KD Thời Trang Hà Thành • Bán lẻ đa kênh Shopee/POS, kiểm định Benford |
| `demo-vcb@believeledger.vn` | `password123` | `bank` | Bank | Vietcombank SME • Thẩm định hạn mức tín dụng theo Luật Các TCTD 2024 |
| `demo-bidv@believeledger.vn` | `password123` | `bank` | Bank | BIDV SME Banking • Tài trợ chuỗi cung ứng nông sản & bảo lãnh |
| `demo-vietin@believeledger.vn` | `password123` | `bank` | Bank | VietinBank SME • Chấm điểm rủi ro tự động qua Open API TT 64/2024 |
| `demo-tax@believeledger.vn` | `password123` | `tax` | Tax | Chi Cục Thuế (Demo) • Giám sát Mẫu S1a/S2a khi bỏ thuế khoán, K-Anonymity $K \ge 5$ |
| `demo-admin@believeledger.vn` | `password123` | `admin` | Admin | BelieveLedger Admin • Kiểm toán cây Merkle, nhật ký bảo mật cấp 3 TT 50 |

*Ghi chú bảo mật:* Cơ chế seed chỉ kích hoạt lúc container startup; API đăng ký công khai chỉ cho phép tạo tài khoản `hkd`, ngăn chặn hoàn toàn leo thang đặc quyền.

## Cấu trúc thư mục Backend

```
backend/
├── app/
│   ├── main.py            # Entry point FastAPI & đăng ký routers
│   ├── config.py          # Cấu hình Settings (Pydantic BaseSettings)
│   ├── database.py        # Async engine & sessionmaker SQLAlchemy
│   ├── models.py          # ORM models (User, Transaction, Consent, AuditLog...)
│   ├── schemas.py         # Pydantic schemas xác thực request / response
│   ├── auth.py            # JWT token & RBAC middleware
│   ├── services.py        # Pipeline Ingestion, Normalization, MinIO, Consent Cron
│   ├── analytics.py       # FHS 5 trụ cột, Stress-Test Basel III, S1a & S2a reports
│   ├── merkle.py          # Cấu trúc cây Merkle RFC 6962 SHA-256
│   ├── routers.py         # 10 nhóm API routes (auth, txs, passport, s1a, s2a, tax, bank...)
│   ├── migrations.py      # Schema migrations tự động khi container start
│   ├── seed.py            # Seed idempotent 8 demo personas và giao dịch mẫu
│   └── logging_config.py  # Structured logging chuẩn ATTT
├── tests/                 # 126 unit & integration tests
├── sample-data/           # Dữ liệu mẫu hiệu chuẩn (xem PROVENANCE.md)
└── requirements.txt       # Dependencies chính khóa phiên bản
```
