# BelieveLedger

## Đối tượng phục vụ

- Hộ kinh doanh (HKD) và cá nhân kinh doanh.
- Ngân hàng / tổ chức tín dụng.
- Cơ quan thuế.
- Đội ngũ quản trị hệ thống (vận hành, giám sát).

## Hai nền tảng cốt lõi

### Core 1 — Dữ liệu

Lấy dữ liệu từ các nguồn khác nhau và xử lý chúng thành dữ liệu giao dịch có thể sử dụng.

### Core 2 — Dịch vụ dựa trên Core 1

- Xuất hóa đơn.
- Phân loại tín dụng.
- Dự đoán tín dụng.
- Chấm điểm B2B cho ngân hàng.
- Xác định hạn mức an toàn, lập lịch trả nợ và cảnh báo.
- Tạo hộ chiếu để đến ngân hàng và xuất hóa đơn.

## Giá trị

Dựa trên hai core (dữ liệu đáng tin cậy → dịch vụ tài chính từ dữ liệu đó):

- **Minh bạch** — mọi số liệu đều gắn nguồn gốc (Data Provenance); điểm sức khỏe tài chính và hộ chiếu tín dụng kèm mã lý do giải trình (Explainable AI), không phải hộp đen.
- **Bảo vệ** — dữ liệu cá nhân tuân thủ Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP: chia sẻ dữ liệu theo đồng thuận có thu hồi (thời hạn $\le 180$ ngày theo TT 64/2024); báo cáo tổng hợp cho cơ quan thuế được ẩn danh K-Anonymity ($K \ge 5$).
- **Hỗ trợ** — hộ kinh doanh không cần kế toán chuyên nghiệp vẫn có sổ kế toán số chuẩn hóa: **Mẫu S1a-HKD** (cho hộ có doanh thu $\le 1$ tỷ đồng/năm) và **Mẫu S2a-HKD** (cho hộ chịu thuế doanh thu $> 1$ tỷ đồng/năm theo 4 nhóm ngành Phụ lục I Thông tư 40/2021/TT-BTC) chuẩn Thông tư 152/2025/TT-BTC và hồ sơ tín dụng số chuẩn hóa để tiếp cận vốn ngân hàng nhanh hơn.

## Khung Pháp lý & Phạm vi Thử nghiệm (Regulatory Sandbox Scope)

BelieveLedger được thiết kế tuân thủ các quy định hiện hành và sẵn sàng tham gia cơ chế thử nghiệm có kiểm soát:

1. **Nghị định 94/2025/NĐ-CP & Thông tư 19/2026/TT-NHNN**:
   - BelieveLedger dự kiến đăng ký Cơ chế thử nghiệm có kiểm soát (Sandbox) trong lĩnh vực ngân hàng cho giải pháp **(a) Chấm điểm tín dụng** và **(b) Chia sẻ dữ liệu qua giao diện lập trình ứng dụng mở (Open API)** trước khi kết nối LOS/LMS chính thức với các tổ chức tín dụng.
   - Giấy chứng nhận tham gia cơ chế thử nghiệm không phải là giấy phép kinh doanh; thời gian thử nghiệm tối đa 2 năm.
2. **Thông tư 64/2024/TT-NHNN**:
   - Tuân thủ tiêu chuẩn kỹ thuật Open API ngành Ngân hàng (Phụ lục 01 & 02).
   - Thời hạn hiệu lực của thỏa thuận chia sẻ dữ liệu (Consent) tối đa **180 ngày** (hệ thống tự động kiểm soát và chặn `expires_days > 180`).
   - Lưu trữ nhật ký truy vết giao dịch (Audit Log) trực tuyến tối thiểu **3 tháng** và sao lưu tối thiểu **1 năm** (cơ chế lưu trữ 2 tầng: PostgreSQL Hot 90 ngày + MinIO Cold 400 ngày).
   - Đảm bảo an toàn thông tin hệ thống từ cấp độ 3 trở lên.
3. **Nghị định 141/2026/NĐ-CP, Thông tư 152/2025/TT-BTC & Thông tư 40/2021/TT-BTC**:
   - Tự động phân luồng sổ kế toán số: Hộ có doanh thu $\le 1$ tỷ đồng/năm thuộc diện miễn thuế GTGT/TNCN áp dụng Mẫu **S1a-HKD**; Hộ có doanh thu $> 1$ tỷ đồng/năm áp dụng Mẫu **S2a-HKD** (Sổ doanh thu hàng hóa, dịch vụ chịu thuế).
   - Áp dụng 4 nhóm ngành kinh tế tính thuế theo Phụ lục I Thông tư 40/2021/TT-BTC: Phân phối (1.5%), Dịch vụ/Lưu trú (7.0%), Sản xuất/F&B (4.5%), Hoạt động khác (3.0%).

## Pipeline dữ liệu và phân tích

```mermaid
flowchart TD
    A["Nguồn dữ liệu"] --> B1["Sao kê ngân hàng\nCSV / XLSX / API"]
    A --> B2["Hóa đơn điện tử"]
    A --> B3["POS / Sàn TMĐT\nKiotViet / Shopee / …"]

    B1 --> C["Data Ingestion (Core 1)\nTiếp nhận dữ liệu đa nguồn"]
    B2 --> C
    B3 --> C
    C --> D["Data Cleaning & Normalization (Core 1)\nChuẩn hóa ngày, tiền, nội dung, nguồn"]
    D --> E["Transaction Classification (Core 1)\nRule Engine + NLP phân loại giao dịch"]
    E --> F["Data Trust Engine (Core 1)\nĐánh giá độ tin cậy của dữ liệu"]
    F --> G["Cash Flow Analytics (Core 2)\nDoanh thu / chi phí / dòng tiền / mùa vụ"]
    G --> H1["S1a-HKD & S2a-HKD\n(Sổ kế toán số TT 152/2025)"]
    G --> H2["Dashboard dòng tiền"]
    G --> H3["Forecast Fan Chart\n7 / 30 / 90 ngày"]
    G --> I["Financial Health Engine (Core 2)\nTính chỉ số sức khỏe tài chính FHS"]
    G --> I2["Stress Test Basel III\n5 Scenarios & DSCR"]
    I --> J["Credit Passport Engine (Core 2)\nTạo hồ sơ tài chính / Credit Passport"]
    I2 --> J
    J --> K["Consent Sharing Hub (Core 2)\nNgười dùng chọn dữ liệu được chia sẻ (<=180d)"]
    K --> L["Ngân hàng / tổ chức tín dụng / đối tác (Core 2)"]
```

## Nhóm chức năng

### A. Cho hộ kinh doanh

- Đăng ký / đăng nhập (RBAC).
- Upload sao kê ngân hàng.
- Upload hóa đơn điện tử XML / CSV.
- Import POS / e-commerce (Shopee, KiotViet).
- Tự động phân loại giao dịch (Rule Engine + SGD Classifier).
- Người dùng sửa phân loại (HITL Personalized Memory).
- Dashboard dòng tiền & doanh thu/chi phí.
- Dự báo dòng tiền (Zero-imputed Grid, Inflow/Outflow).
- Cảnh báo thiếu tiền & rủi ro thanh khoản.
- Xuất Sổ S1a-HKD (HKD ≤ 1 tỷ).
- Xuất Sổ S2a-HKD theo 4 nhóm ngành (HKD > 1 tỷ).
- Financial Health Score (FHS 5 trụ cột).
- Data Trust Score & Cây Merkle Audit Trail.
- Stress Test khả năng trả nợ chuẩn Basel III (DSCR).
- Tạo Credit Passport điện tử.
- Chia sẻ hồ sơ cho ngân hàng (thời hạn ≤ 180 ngày).
- Thu hồi quyền chia sẻ tức thì (Instant Revocation).

### B. Cho ngân hàng

- Nhận hồ sơ với consent.
- Xem Credit Passport.
- Xem mức độ xác minh dữ liệu.
- Xem cash-flow summary.
- Xem risk indicators.
- Yêu cầu thêm dữ liệu.
- Export hồ sơ.
- API tích hợp với hệ thống thẩm định.
- Theo dõi tình hình sau giải ngân trong tương lai.

### C. Cho hệ thống BelieveLedger

- Data ingestion.
- Data normalization.
- Transaction reconciliation.
- Transaction classification.
- Anomaly detection.
- Data verification.
- Financial analytics.
- Forecasting.
- Financial Health Engine.
- Passport generation.
- Consent management.
- Audit logging.

### D. Cho Cục Thuế / cơ quan thuế

- Nhận báo cáo thuế được hộ kinh doanh chủ động chia sẻ qua Scoped Consent.
- Xem Sổ S1a-HKD (hộ ≤ 1 tỷ đồng) và Mẫu S2a-HKD (hộ > 1 tỷ đồng) đối soát doanh thu chịu thuế theo 4 nhóm ngành Thông tư 40/2021/TT-BTC.
- Kiểm tra mức độ đầy đủ của dữ liệu, chứng từ và hóa đơn điện tử XML.
- Đối soát doanh thu 3 bên (Triangulation Matrix) giữa ngân hàng, POS, hóa đơn và sàn TMĐT.
- Phát hiện giao dịch bất thường (Robust MAD) và phân loại dòng tiền cá nhân (`personal_transfer`) không tính thuế.
- Xem Tax Readiness / Compliance Score.
- Theo dõi trạng thái hoàn thiện hồ sơ của hộ kinh doanh.
- Dashboard thống kê theo khu vực, ngành nghề, kỳ báo cáo.
- Nhận báo cáo tổng hợp, ẩn danh K-Anonymity ($K \ge 5$) phục vụ phân tích chính sách.
- API tích hợp với hệ thống cơ quan thuế trong tương lai.

## Danh mục 8 Demo Personas (Kiểm Thử Đa Tác Nhân & Thẩm Định Nghiệp Vụ)

Hệ thống cung cấp sẵn 8 Demo Personas đại diện cho đầy đủ 4 nhóm vai trò và kịch bản thực tế:

| Nhóm Vai trò | Persona ID & Email | Tên Định danh & Mô tả Thực tế | Phân loại & Chỉ số Tài chính | Căn cứ Pháp lý Áp dụng |
|---|---|---|---|---|
| **Hộ Kinh Doanh** | `hkd1`<br>`demo-hkd@believeledger.vn` | **Hộ KD Cà Phê Xanh**<br>F&B • TP. Hồ Chí Minh • MST 0312345678 | FHS 30 (Hạng D - Báo động)<br>Dòng tiền âm (-738M), kịch bản tái cơ cấu | Nhóm 3 TT 40/2021 (Thuế 4.5%), NĐ 141/2026 |
| **Hộ Kinh Doanh** | `hkd2`<br>`demo-hkd2@believeledger.vn` | **Hộ KD Nông Sản Tây Nguyên**<br>Nông sản • Đắk Lắk • MST 6001234567 | Doanh thu > 1 tỷ đồng/năm<br>Chịu thuế theo Mẫu S2a-HKD | Nhóm 1 TT 40/2021 (Thuế 1.5%), TT 152/2025 |
| **Hộ Kinh Doanh** | `hkd3`<br>`demo-hkd3@believeledger.vn` | **Hộ KD Thời Trang Hà Thành**<br>Bán lẻ may mặc • Hà Nội • MST 0109876543 | Đa kênh: Shopee + POS KiotViet + VCB<br>Kiểm định định luật Benford | Nhóm 1 TT 40/2021 (Thuế 1.5%), Luật 20/2023 |
| **Ngân Hàng** | `vcb`<br>`demo-vcb@believeledger.vn` | **Vietcombank (Demo)**<br>Cán bộ Thẩm định Tín dụng SME | Thẩm định hạn mức tín dụng & luân chuyển dòng tiền điện tử | Luật Các TCTD số 32/2024/QH15 (Đ.102) |
| **Ngân Hàng** | `bidv`<br>`demo-bidv@believeledger.vn` | **BIDV SME Banking (Demo)**<br>Cán bộ Tín dụng Chuỗi cung ứng | Tài trợ vốn lưu động và thẩm định bảo lãnh thu mua nông sản | Luật Các TCTD số 32/2024/QH15 |
| **Ngân Hàng** | `vietin`<br>`demo-vietin@believeledger.vn` | **VietinBank SME (Demo)**<br>Cán bộ Chấm điểm Tín dụng Số | Chấm điểm rủi ro tự động qua Open API chuẩn hóa | Thông tư 64/2024/TT-NHNN, NĐ 94/2025 |
| **Cơ Quan Thuế** | `tax`<br>`demo-tax@believeledger.vn` | **Chi cục Thuế (Demo)**<br>Cán bộ Quản lý Thuế HKD | Giám sát Mẫu S1a/S2a, kiểm soát chuyển đổi bỏ thuế khoán | TT 152/2025, NQ 198/2025, NĐ 141/2026 |
| **Quản Trị Viên** | `admin`<br>`demo-admin@believeledger.vn` | **BelieveLedger Admin**<br>Quản Trị Viên Hệ Thống | Kiểm toán hệ thống, phân quyền đối tác, nhật ký bảo mật | TT 50/2024/TT-NHNN, Luật 91/2025/QH15 |

## Phát triển & CI/CD

### Pipeline (GitHub Actions)

| Workflow | Chạy khi | Việc làm |
|---|---|---|
| `ci.yml` | PR vào main, push main, merge queue | **Regression suite** (Ma trận VII — fail-fast), Backend test + coverage gate (overall ≥70%, analytics ≥80%), Frontend lint+build, Docker build-check, **Trivy source scan** (gate CRITICAL trên lockfile) |
| `cd.yml` | push main, tag `v*`, workflow_dispatch | Build + push GHCR (kèm SLSA provenance + SBOM), **Trivy image scan** (CRITICAL gate), SARIF → artifacts |
| `codeql.yml` | (tạm tắt — chờ Author bật Code scanning) | CodeQL JS/TS + Python |
| Dependabot | thứ Hai hằng tuần | cập nhật actions/npm/pip (gom nhóm) |

### Regression Suite (đóng băng)

File [`backend/tests/test_regression_suite.py`](../../backend/tests/test_regression_suite.py) chứa các test **không được sửa theo code mới**. Mỗi test tương ứng 1 dòng trong Ma trận VII. Khi test fail → đó là regression thật, phải giải thích và cập nhật spec trước khi sửa test.

| Test | Vùng bảo vệ | Spec ref |
|---|---|---|
| `test_regression_rbac_bank_register_blocked` | POST register role=bank → 403/422 | Ma trận VII |
| `test_regression_s1a_gate_1ty_eligible` | Revenue < 1 tỷ → exceeds=False | Ma trận VII |
| `test_regression_s1a_gate_1ty_exceeds` | Revenue ≥ 1 tỷ → exceeds=True | Ma trận VII |
| `test_regression_k_anonymity_group_suppression` | Nhóm <5 → gộp "Khác" | Ma trận VII |
| `test_regression_consent_scope_s2a_denied` | shared_fields s2a=False → 403 | Phase 1 Fix #1 |
| `test_regression_stress_test_endpoint_exists` | GET /passport/stress-test → 200 | Ma trận VII |

### Test Suite Metrics & Coverage Gate (Đo lường Tháng 09/2026)

Hệ thống sở hữu bộ kiểm thử tự động toàn diện với **126 tests** (20 test modules) đạt **tỷ lệ vượt qua 100% (126 passed)** trong thời gian thực thi ~31-36s:

| Hạng mục kiểm thử | Module / File kiểm thử | Số lượng tests | Kết quả |
|---|---|:---:|:---:|
| **Regression Suite** (đóng băng) | `test_regression_suite.py` | 6 | 🟢 6/6 PASS |
| **Tax Compliance & S1a/S2a** | `test_tax_compliance_reports.py` | 7 | 🟢 7/7 PASS |
| **Consent Lifecycle & Expiration (≤180d)** | `test_consent_lifecycle.py` | 4 | 🟢 4/4 PASS |
| **FCFDS & Basel III Stress Test** | `test_fcfds_and_stress_engine.py` | 6 | 🟢 6/6 PASS |
| **Merkle Tree RFC 6962 & Proofs** | `test_merkle_tree.py` | 13 | 🟢 13/13 PASS |
| **NLP Banking Slang Normalizer** | `test_nlp_normalizer.py` | 14 | 🟢 14/14 PASS |
| **ML Transaction Classifier** | `test_ml_classifier.py` | 12 | 🟢 12/12 PASS |
| **HITL Classification Rules & Memory** | `test_hitl_classification_rules.py` | 6 | 🟢 6/6 PASS |
| **Triangulation Matrix (Đối soát 3 bên)** | `test_triangulation_matrix.py` | 6 | 🟢 6/6 PASS |
| **K-Anonymity Privacy ($K \ge 5$)** | `test_k_anonymity_privacy.py` | 2 | 🟢 2/2 PASS |
| **XML Electronic Invoice Ingestion** | `test_xml_invoice_ingestion.py` | 5 | 🟢 5/5 PASS |
| **Benford's Law Forensic Audit** | `test_benford_law.py` | 3 | 🟢 3/3 PASS |
| **Retail Audit Metrics & TSR** | `test_retail_audit_metrics.py` | 4 | 🟢 4/4 PASS |
| **Adversarial Security & SQLi/XSS** | `test_adversarial_security.py` | 10 | 🟢 10/10 PASS |
| **RBAC & Auth Isolation** | `test_auth_rbac.py` | 6 | 🟢 6/6 PASS |
| **Bank Organizations Directory** | `test_bank_organizations.py` | 5 | 🟢 5/5 PASS |
| **Credit Passport & Trust Tiers** | `test_credit_passport.py` | 4 | 🟢 4/4 PASS |
| **Per-Metric Trust & Audit Trail** | `test_per_metric_trust.py` | 2 | 🟢 2/2 PASS |
| **User Versioned Cache & Multi-tenant** | `test_user_versioned_cache.py` | 8 | 🟢 8/8 PASS |
| **Data Ingestion Pipeline** | `test_ingestion_pipeline.py` | 3 | 🟢 3/3 PASS |
| **TỔNG CỘNG TEST SUITE** | **20 modules kiểm thử** | **126 tests** | 🟢 **126/126 PASS (100%)** |

#### Bảng Đo Lường Độ Phủ Code (Coverage Actuals)

| Module | Tổng dòng lệnh | Dòng chưa phủ | Độ phủ thực tế |
|---|:---:|:---:|:---:|
| `app/schemas.py` | 383 | 11 | **97%** |
| `app/nlp.py` | 99 | 6 | **94%** |
| `app/merkle.py` | 75 | 6 | **92%** |
| `app/config.py` | 43 | 4 | **91%** |
| `app/cache.py` | 91 | 11 | **88%** |
| `app/classifier.py` | 171 | 23 | **87%** |
| `app/auth.py` | 45 | 7 | **84%** |
| `app/services.py` | 1,066 | 228 | **79%** |
| `app/bank_orgs.py` | 95 | 20 | **79%** |
| `app/analytics.py` | 617 | 174 | **72%** |
| **TỔNG TOÀN BỘ CORE BACKEND (`app/`)** | **3,893** | **1,122** | **71%** (Vượt ngưỡng gate 70%) |

### Quy trình phát triển: Stacked PRs (chuẩn 2026)

Main đang được Author bảo vệ → team phát triển theo **stack** (chuỗi PR nhỏ
xếp tầng, review song song, merge 1 lần khi Author sẵn sàng):

```bash
# Lần đầu (đã làm cho PR #1):
gh extension install github/gh-stack
gh stack init feat/ci-cd-docker-deployment   # adopt nhánh PR #1 làm tầng đáy
gh stack submit                              # link stack lên GitHub

# Mỗi scope mới (vd: frontend improvements):
git checkout feat/ci-cd-docker-deployment    # từ tầng dưới cùng
gh stack add feat/frontend-improvements      # tạo nhánh trên tầng đáy
# ... code, commit ...
gh stack submit                              # tạo PR mới trỏ vào nhánh dưới

# Xem / merge:
gh stack view                                # sơ đồ stack
gh stack merge                               # merge cả stack (cần quyền merge)
```

- Mỗi PR trong stack phải **CI xanh** trước khi submit tầng trên.
- GitHub tự chạy CI cho mọi tầng (đánh giá theo base = main).
- Author merge tầng trên cùng = cả stack về main theo đúng thứ tự; hoặc merge
  từng tầng — các tầng trên tự rebase + retarget.
- Tránh stack sâu > 3-4 tầng; khi Author đã merge PR dưới, chạy `gh stack sync`
  để rebase phần còn lại lên main.
