# Chuyển đổi deploy: Docker Compose ↔ Vercel + Supabase

> Tài liệu này phân biệt rõ **2 kiến trúc vận hành** của BelieveLedger:
> - **Kiến trúc A — Docker Compose**: dùng khi **vận hành thực tế** (scale tùy ý).
> - **Kiến trúc B — Vercel + Supabase**: dùng cho **demo chung kết** (nhanh, miễn phí).
>
> ⚠️ **Quy tắc vàng:** Kiến trúc B là *tạm thời cho demo*. Kiến trúc A là *mặc định lâu dài*.
> Không được làm B phá vỡ khả năng chạy A.

---

## 1. So sánh 2 kiến trúc

| Thành phần | A. Docker Compose (sản xuất) | B. Vercel + Google Cloud Run + Supabase (demo) |
|---|---|---|
| **Frontend** | Container nginx (static SPA) | Vercel (build static, CDN) |
| **Backend** | Container FastAPI (uvicorn) | Google Cloud Run (Docker, serverless container) |
| **Database** | PostgreSQL 17 container | Supabase Postgres (managed pooler) |
| **Storage** | MinIO container (S3) | Supabase Storage (S3-compatible) / Local disk |
| **URL** | localhost + Cloudflare tunnel | HTTPS miễn phí (Vercel + Google Cloud Run) |
| **Scale** | Docker Compose → Swarm/K8s | Scale-to-zero tự động (0 instances khi idle) |
| **Chi phí** | Miễn phí (máy local) | Miễn phí (Always Free Cloud Run: 2M reqs, 360k GiB-s RAM, 180k vCPU-s/tháng + Supabase Free) |
| **Dữ liệu** | Volumes local (data residency) | Cloud (Supabase, data ra nước ngoài) |

**Kết luận:** A giữ quyền kiểm soát dữ liệu + scale (đúng chuẩn Luật 91/2025 về data residency). B chỉ để trình diễn.

---

## 2. Kiến trúc A — Docker Compose (vận hành thực tế)

**Khi dùng:** production thật, cần scale tùy ý, dữ liệu trong nước.

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ PostgreSQL 17│   │    MinIO     │   │   Backend    │
│  (container) │   │  (container) │   │  FastAPI     │
└──────┬───────┘   └──────┬───────┘   └──────┬───────┘
       │                  │                  │
       └──────────────────┴──────────────────┘
                          │
                   ┌──────┴───────┐
                   │   Frontend   │
                   │ nginx (SPA)  │
                   │  proxy /api  │
                   └──────┬───────┘
                          │
                   ┌──────┴───────┐
                   │  Cloudflare  │  ← demo URL public
                   │   tunnel     │
                   └──────────────┘
```

**Cách chạy (như hiện tại):**
```bash
cd infra
docker compose up -d --build
# Frontend:  http://localhost:8088
# API docs:  http://localhost:8000/docs
```

---

## 3. Kiến trúc B — Vercel + Google Cloud Run + Supabase (demo chung kết)

**Khi dùng:** demo, muốn URL public nhanh, không cần docker local, hoàn toàn miễn phí.

```
┌──────────────────┐      ┌──────────────────┐
│   Vercel         │      │ Google Cloud Run │
│  Frontend SPA    │ ───► │  Backend FastAPI │
│  (React + Vite)  │  /api │  (Docker container)
└──────────────────┘      └────────┬─────────┘
                                   │
                     ┌─────────────┴─────────────┐
                     │                           │
              ┌──────┴──────┐           ┌────────┴────────┐
              │  Supabase   │           │ Supabase Storage│
              │  Postgres   │           │  (S3-compatible)│
              └─────────────┘           └─────────────────┘
```

### Vì sao backend KHÔNG lên Vercel Functions?
Vercel hỗ trợ FastAPI, nhưng giới hạn serverless đập vào kiến trúc BelieveLedger:
- **Request body ≤ 4.5MB** — backend hiện cho upload 50MB → upload chết.
- **Filesystem ephemeral** — fallback lưu file local (`storage/`) bị xóa bất kỳ lúc nào.
- **Cold start** — ML (scikit-learn ~200MB) mỗi lần khởi động rất chậm.
- `lifespan` chạy migrations/seed mỗi cold start → race condition.

→ **Backend là container Docker trên Google Cloud Run** — giữ nguyên code, không refactor, tự động scale-to-zero khi không dùng.

---

## 4. Hướng dẫn chuyển đổi (B → demo)

### Bước 1: Backend → Google Cloud Run (tự động 100% qua GitHub Actions)
1. Push code hoặc trigger workflow `deploy.yml`.
2. GitHub Actions tự động build Docker container từ `backend/Dockerfile` và deploy lên Cloud Run.
3. Không cần thao tác lệnh local nào.
4. Các biến môi trường được tự động inject từ GitHub Secrets:

| Biến | Giá trị (demo) | Ghi chú |
|---|---|---|
| `DATABASE_URL` | URL Supabase Postgres | xem Bước 2 |
| `MINIO_ENDPOINT` | Supabase Storage S3 endpoint | xem Bước 3 |
| `MINIO_ACCESS_KEY` | Supabase service key | |
| `MINIO_SECRET_KEY` | Supabase service secret | |
| `MINIO_BUCKET` | tên bucket trong Supabase | |
| `MINIO_SECURE` | `true` | phải bật SSL |
| `JWT_SECRET_KEY` | giá trị ngẫu nhiên mạnh | backend/pydantic đọc env `JWT_SECRET_KEY`. KHÔNG dùng `change-me` (backend sẽ từ chối khởi động) |
| `CORS_ORIGINS` | URL frontend Vercel | xem Bước 4 |
| `SEED_DEMO_DATA` | `true` (lần đầu) → `false` sau | tránh reseed |

### Bước 2: Database → Supabase Postgres
1. Tạo project Supabase → lấy **Connection string** (dùng URI pooler).
2. Backend tự chạy migration ở `lifespan` → không cần thao tác schema thủ công.
3. ⚠️ Supabase Free: DB ngưng sau **1 tuần không hoạt động** → chạy lại khi cần demo.

> #### 🛡️ Quyết định bảo mật khi tạo project Supabase
> Khi **Init Project**, để **TẮT** cả 2 tùy chọn sau (mặc định Supabase bật):
>
> | Tùy chọn | Quyết định | Lý do |
> |---|---|---|
> | **Enable Data API** (PostgREST `/rest/v1/*`) | 🔴 **TẮT** | Backend dùng `asyncpg` nối **trực tiếp** tới PostgreSQL qua pooler, **không dùng** `supabase-js`/REST. Tắt để thu nhỏ bề mặt tấn công (không có endpoint công khai). |
> | **Automatically expose new tables** | 🔴 **TẮT** | Chỉ có tác dụng khi có Data API. Tắt để không tự cấp quyền cho role `anon`/`authenticated` lên bảng mới. |
>
> **Vì sao tắt vẫn OK:** Cảnh báo *"Client libraries need Data API"* của Supabase chỉ áp dụng cho dự án dùng client library (JS/mobile) query thẳng DB. BelieveLedger:
> ```
> React Frontend ──► FastAPI (/api/v1/*) ──► SQLAlchemy + asyncpg ──► Supabase Postgres (pooler)
>    (Vite SPA)          (REST của backend)                (direct TCP, qua pooler)
> ```
> - **Frontend** gọi API của **backend FastAPI**, không gọi thẳng Supabase.
> - **Backend** nối **trực tiếp** PostgreSQL qua `postgresql+asyncpg://...pooler.supabase.com:6543/postgres` — không qua PostgREST.
> - **Supabase Storage** (S3) vẫn giữ để upload file qua `minio` SDK.
>
> → Backend vẫn đọc/ghi DB bình thường dù Data API tắt.
>
> Nếu **sau này** muốn frontend đọc **bảng public chỉ-đọc** trực tiếp qua `supabase-js`, mới nên bật — khi đó **bắt buộc** có **RLS policy** cho từng bảng. Hiện tại: **tắt là chuẩn và an toàn nhất**.

### Bước 3: Storage → Supabase Storage (thay MinIO)
1. Tạo bucket (vd: `believeledger-files`).
2. Trong Supabase Settings → **Storage → S3 Access Keys**: tạo key.
3. Lấy **Endpoints** (S3 API): `https://<project>.supabase.co/storage/v1/s3`.
4. Điền vào `MINIO_*` ở Bước 1.
5. ⚠️ `minio==7.2.20` (SDK) tương thích S3 → không cần đổi code. Giới hạn file 50MB (khớp `MAX_UPLOAD_SIZE`).

### Bước 4: Frontend → Vercel
1. Import repo vào Vercel, chọn framework **Vite**.
2. Build settings:
   - Build command: `pnpm build` (hoặc `npm run build`)
   - Output directory: `dist`
3. Biến môi trường:
   - `VITE_API_URL=https://<service-name>-<hash>-<region>.a.run.app/api/v1` (tự động inject qua GitHub Actions)
   - (Hoặc đổi trong `frontend/src/api/client.ts` nếu hardcode)
4. Deploy → URL `https://<project>.vercel.app`.

### Bước 5: CORS + bảo mật (quan trọng)
- **CORS**: `CORS_ORIGINS` của backend phải chứa URL Vercel:
  ```
  https://<project>.vercel.app,http://localhost:5173
  ```
- **Không bật debug**: `DEBUG=false`, `JWT_SECRET_KEY` mạnh (backend sẽ từ chối `change-me`).
- Nếu muốn chặn truy cập lạ: bật **Vercel Authentication** (demo) hoặc **Cloud Armor / IAP** (Cloud Run).

---

## 5. Trả ngược về kiến trúc A (Docker Compose)

**Khi nào trả về:** sau demo, hoặc khi vào vận hành thật.

### Các thay đổi cần hoàn tác

| Bước | Làm gì | Cách trả ngược |
|---|---|---|
| 1 | Backend trên Google Cloud Run | Tắt/Xóa service Cloud Run, chạy lại `docker compose up -d --build` |
| 2 | Database Supabase | Đổi `DATABASE_URL` về local (`.env` trong infra) |
| 3 | Storage Supabase | Đổi `MINIO_ENDPOINT` về `localhost:9100`, `MINIO_SECURE=false` |
| 4 | Frontend trên Vercel | Xóa project, dùng lại nginx container (có sẵn) |
| 5 | CORS thêm domain Vercel | Xóa URL Vercel khỏi `CORS_ORIGINS` |

### Kiểm tra sau khi trả ngược
```bash
cd infra
docker compose up -d --build
# Frontend lên http://localhost:8088
# Login demo-hkd / demo-bank / demo-tax @believeledger.vn
# Health: http://localhost:8000/api/v1/health
```

> 💡 **Mẹo:** Không commit `.env` của demo vào git. Giữ file `.env` local riêng cho từng kiến trúc.

---

## 6. Tóm tắt quyết định

- ✅ **Demo (kiến trúc B):** Vercel + Google Cloud Run + Supabase.
- ✅ **Vận hành thật (kiến trúc A):** Docker Compose (trở về mặc định).
- ⚠️ **Không bao giờ** để demo làm phá vỡ luồng build Docker hiện tại.
- 📌 **An toàn dữ liệu (Luật 91/2025):** Dữ liệu thật chỉ nằm local/Docker (data residency). Supabase/cloud chỉ chứa dữ liệu demo.

---

## 7. Deploy Automation (GitHub Actions — Google Cloud Run + Vercel)

> ⚠️ **Quy chuẩn CI/CD tự động 100%:**
> - Tuyệt đối **KHÔNG dùng script deploy local** (`.ps1`, `.sh`) trên máy cá nhân để tránh rò rỉ secrets/tokens vào shell history.
> - Toàn bộ quy trình build container, xác thực, inject biến môi trường và triển khai diễn ra khép kín trên **GitHub Actions** (`.github/workflows/deploy.yml`).
> - **Chuyển giao URL tự động (Chaining)**: Backend Cloud Run deploy trước, URL mới nhất được chuyển tự động sang job Frontend Vercel để build static assets — không cần copy-paste thủ công.

### Cơ chế deploy
Triển khai tự động khi push **tag `v*`** hoặc qua **workflow_dispatch** (thủ công, hỗ trợ chọn thành phần):

```bash
# Cách 1: Tag phiên bản (Release Gate chính thức) → workflow tự deploy Backend Cloud Run rồi Frontend Vercel
git tag v1.0.0-demo
git push origin v1.0.0-demo

# Cách 2: Deploy thủ công linh hoạt qua GitHub CLI / UI Actions
# - Deploy toàn bộ (Backend Cloud Run xong tự động chain URL sang Frontend Vercel):
gh workflow run deploy.yml --ref main -f component=all

# - Chỉ deploy Frontend lên Vercel (~30s - 1 phút):
gh workflow run deploy.yml --ref main -f component=frontend

# - Chỉ deploy Backend lên Google Cloud Run:
gh workflow run deploy.yml --ref main -f component=backend
```

Workflow `deploy.yml` tự động:
1. Xác thực an toàn với Google Cloud bằng Service Account JSON key (`google-github-actions/auth@v2`).
2. Google Cloud Build đóng gói Docker container từ `backend/` và triển khai lên **Google Cloud Run** (`google-github-actions/deploy-cloudrun@v2`) với cấu hình Scale-to-Zero ($0 chi phí khi idle), RAM 1GiB, 1 vCPU, khu vực `asia-southeast1` (Singapore).
3. Xuất URL Cloud Run (`steps.deploy.outputs.url`) và tự động truyền sang job **Frontend Vercel** để build và deploy lên toàn cầu.

---

### Các GitHub Secrets cần thiết lập

| Secret | Vai trò | Bắt buộc |
|---|---|---|
| `GCP_SA_KEY` | Toàn bộ nội dung file JSON key của Service Account GCP | ✅ Bắt buộc cho Backend |
| `SUPABASE_DATABASE_URL` | Chuỗi kết nối Supabase Postgres (dùng URI pooler) | ✅ Bắt buộc cho Backend |
| `JWT_SECRET_KEY` | Khóa ký JWT ngẫu nhiên bảo mật (KHÔNG dùng `change-me`) | ✅ Bắt buộc cho Backend |
| `VERCEL_TOKEN` | Access token của tài khoản Vercel | ✅ Bắt buộc cho Frontend |
| `VERCEL_ORG_ID` | Organization ID / User ID trên Vercel | ✅ Bắt buộc cho Frontend |
| `VERCEL_PROJECT_ID` | Project ID trên Vercel | ✅ Bắt buộc cho Frontend |

---

### Các GitHub Variables (Repository Variables)

| Variable | Giá trị mặc định | Vai trò |
|---|---|---|
| `GCP_PROJECT_ID` | *(Project ID trên GCP của bạn)* | Định danh dự án Google Cloud Platform |
| `GCP_REGION` | `asia-southeast1` | Vùng Cloud Run (Singapore - latency tối ưu cho VN) |
| `GCP_SERVICE_NAME` | `believeledger-backend` | Tên dịch vụ Cloud Run |
| `VERCEL_PROJECT` | `believeledger-demo` | Tên dự án Vercel (dùng cho cấu hình CORS) |
| `FRONTEND_API_URL` | *(URL Cloud Run hoặc fallback)* | Fallback API URL khi deploy riêng lẻ Frontend |

---

### 🏛️ Hướng dẫn chi tiết thiết lập Google Cloud Platform (GCP)

Chỉ cần thao tác 1 lần duy nhất trên GCP Console:

#### Bước 1: Tạo hoặc chọn GCP Project
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Tạo mới một Project (hoặc chọn Project sẵn có đã bật Billing/Thanh toán).
3. Ghi lại **Project ID** (ví dụ: `believeledger-2026`).

#### Bước 2: Kích hoạt các API bắt buộc
Vào thanh tìm kiếm trên cùng của GCP Console hoặc mục **APIs & Services > Library**, tìm và nhấn **Enable** cho 4 API sau:
1. **Cloud Run Admin API** (`run.googleapis.com`)
2. **Cloud Build API** (`cloudbuild.googleapis.com`)
3. **Artifact Registry API** (`artifactregistry.googleapis.com`)
4. **Identity and Access Management (IAM) API** (`iam.googleapis.com`)

#### Bước 3: Tạo Service Account và gán IAM Roles
1. Vào mục **IAM & Admin > Service Accounts** ([console.cloud.google.com/iam-admin/serviceaccounts](https://console.cloud.google.com/iam-admin/serviceaccounts)).
2. Nhấn **+ CREATE SERVICE ACCOUNT**.
3. Đặt tên Service account: `github-deployer` (ID: `github-deployer@<PROJECT_ID>.iam.gserviceaccount.com`).
4. Nhấn **CREATE AND CONTINUE**.
5. Tại bước **Grant this service account access to project**, lần lượt thêm 5 vai trò (Roles) theo nguyên tắc đặc quyền tối thiểu (Least Privilege):
   - **Cloud Run Admin** (`roles/run.admin`) — để tạo và quản lý Cloud Run Service.
   - **Service Account User** (`roles/iam.serviceAccountUser`) — để gán quyền chạy container.
   - **Cloud Build Editor** (`roles/cloudbuild.builds.editor`) — để thực thi build image từ source.
   - **Artifact Registry Administrator** (`roles/artifactregistry.admin`) — để tự động tạo repository `cloud-run-source-deploy` khi deploy từ source lần đầu.
   - **Storage Admin** (`roles/storage.admin`) — để Cloud Run / Cloud Build tự động tạo staging bucket `run-sources-*` lưu source archive.
6. Nhấn **CONTINUE** và **DONE**.

> 🛡️ **Ghi chú bảo mật (DevSecOps 2026):**
> - Service Account JSON Key mang quyền hạn trực tiếp. Sau khi hoàn tất demo hoặc đưa vào vận hành dài hạn, hãy cân nhắc chuyển sang **Workload Identity Federation (WIF)** để loại bỏ hoàn toàn long-lived keys.
> - Nếu sử dụng JSON key cho demo, hãy xóa key ngay trên GCP Console khi kết thúc sự kiện.

#### Bước 4: Tạo và tải Service Account JSON Key
1. Tại danh sách Service Accounts, nhấn vào service account vừa tạo (`github-deployer`).
2. Chuyển sang tab **KEYS** > nhấn **ADD KEY** > chọn **Create new key**.
3. Chọn loại key là **JSON** > nhấn **CREATE**.
4. Trình duyệt sẽ tự động tải về file JSON (ví dụ: `<project-id>-xxx.json`).
5. Mở file JSON này, sao chép toàn bộ nội dung của nó.

#### Bước 5: Cấu hình Secret trên GitHub Repository
1. Mở GitHub Repository của bạn: **Settings > Secrets and variables > Actions**.
2. Tại tab **Secrets**, nhấn **New repository secret**:
   - Tên: `GCP_SA_KEY`
   - Giá trị: Dán toàn bộ nội dung file JSON vừa tải về.
   - Nhấn **Add secret**.
3. Thêm các Secrets còn lại:
   - `SUPABASE_DATABASE_URL`: URI kết nối PostgreSQL Supabase (dạng `postgresql+asyncpg://...` hoặc `postgresql://...`).
   - `JWT_SECRET_KEY`: Khóa ngẫu nhiên mạnh (sinh bằng `python -c "import secrets; print(secrets.token_urlsafe(48))"`).
   - `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`: Xem hướng dẫn bên dưới.
4. Tại tab **Variables**, nhấn **New repository variable**:
   - `GCP_PROJECT_ID`: ID dự án GCP của bạn.
   - `GCP_REGION`: `asia-southeast1` (hoặc để mặc định theo workflow).
   - `GCP_SERVICE_NAME`: `believeledger-backend`.
   - `VERCEL_PROJECT`: Tên dự án Vercel của bạn (ví dụ: `believeledger-demo`).

---

### 🗝️ Cách lấy Secrets từ Vercel và Supabase

#### 1. `VERCEL_TOKEN` (Vercel Access Token)
- Mở [vercel.com/account/tokens](https://vercel.com/account/tokens).
- Chọn **Create** > Đặt tên (VD: `github-actions-deploy`) > Sao chép token ngay.
- Thêm vào GitHub Secret `VERCEL_TOKEN`.

#### 2. `VERCEL_ORG_ID` và `VERCEL_PROJECT_ID`
- **Cách 1 (Nhanh nhất qua CLI)**:
  ```bash
  cd frontend
  npx vercel link --yes
  cat .vercel/project.json
  # Sẽ hiển thị: {"orgId":"team_xxx","projectId":"prj_xxx"}
  ```
- **Cách 2 (Dashboard Vercel)**:
  - `VERCEL_PROJECT_ID`: Vào Project trên Vercel > **Settings > General** > cuộn xuống cuối trang copy **Project ID**.
  - `VERCEL_ORG_ID`: Vào **Account/Team Settings > General** copy **Team ID** (hoặc User ID).

#### 3. `SUPABASE_DATABASE_URL` (Supabase Connection String)
- Supabase dashboard → Project → **Connect** panel.
- Chọn **Session pooler** hoặc **Transaction pooler** URI (`aws-0-<region>.pooler.supabase.com:6543`).
- Định dạng:
  ```
  postgresql+asyncpg://postgres.<project-ref>:<PASSWORD>@aws-0-<region>.pooler.supabase.com:6543/postgres
  ```
- Thêm vào GitHub Secret `SUPABASE_DATABASE_URL`.

---

### 🚀 Kiểm thử Pipeline sau khi cấu hình
Sau khi hoàn tất cài đặt secrets/variables trên GitHub:
1. Vào tab **Actions** trên GitHub repository.
2. Chọn workflow **Deploy** > Nhấn **Run workflow**.
3. Chọn component: `all` > Nhấn **Run workflow**.
4. Quan sát:
   - Job `Deploy Backend (Google Cloud Run)` chạy trước: xác thực GCP, Cloud Build đóng gói Docker, Cloud Run deploy service và healthcheck thành công.
   - Output URL của Cloud Run được tự động bắt và truyền sang job `Deploy Frontend (Vercel)`.
   - Job `Deploy Frontend (Vercel)` tự động inject URL vào Vite bundle, build và deploy lên Vercel.
   - Truy cập URL Vercel được cấp để kiểm tra ứng dụng end-to-end!