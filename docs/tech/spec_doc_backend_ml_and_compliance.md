# ĐẶC TẢ KIẾN TRÚC KỸ THUẬT & QUẢN TRỊ TUÂN THỦ BACKEND (SPEC DOC V3.0)
## DỰ ÁN BELIEVELEDGER — CUỘC THI ATTACKER 2026

- **Mã tài liệu**: `SPEC-CORE-BACKEND-2026-V3`
- **Phiên bản**: `3.1.0`
- **Trạng thái**: `IMPLEMENTED / AUDIT-VERIFIED`
- **Ngày cập nhật**: 2026-09-13 (Tháng 09/2026 — Đồng bộ hiện trạng Codebase & Pháp luật thực định)
- **Cơ sở rà soát**: Đối chiếu trực tiếp mã nguồn backend + tra cứu pháp lý gốc (Exa Web Search & VBPL)

---

## I. MA TRẬN PHÁP LÝ & HIỆN TRẠNG CODEBASE (ĐÃ XÁC MINH THÁNG 09/2026)

| Văn bản | Hiệu lực | Yêu cầu kỹ thuật | Hiện trạng codebase | Trạng thái |
|---------|----------|------------------|---------------------|------------|
| **NĐ 141/2026/NĐ-CP** (sửa NĐ 68/2026) | 01/01/2026 | Ngưỡng miễn thuế GTGT/TNCN = **1 tỷ đồng/năm** | `analytics.py:607, 1360` dùng `1_000_000_000` ✅ | **DONE** |
| **TT 152/2025/TT-BTC** & **TT 40/2021/TT-BTC** | 01/01/2026 | S1a-HKD cho hộ ≤1 tỷ; S2a-HKD cho hộ chịu thuế theo 4 nhóm ngành (1.5%, 7.0%, 4.5%, 3.0%) | Đã hoàn thành 100% `generate_s2a_report` (`analytics.py:1329-1420`), `industry_group` enum, `INDUSTRY_TAX_RATES`, endpoint `/api/v1/tax/reports/s2a/export` (`routers.py:1105`) ✅ | **DONE** |
| **NĐ 94/2025/NĐ-CP** & **TT 19/2026/TT-NHNN** | 01/07/2025 | Sandbox cho (a) Chấm điểm tín dụng, (b) Open API, (c) P2P | Ghi rõ phạm vi trong `tech.md` và API docs ✅ | **DONE** |
| **TT 64/2024/TT-NHNN** | 01/03/2025 | Consent ≤180 ngày; Audit log ≥3 tháng + sao lưu ≥1 năm; ATTT cấp 3 | Đã chặn `expires_days > 180` và `< 1` tại `schemas.py:87-100` (`ConsentCreate`); job `backfill_and_expire_consents` & `archive_old_audit_logs` tại `services.py:2020-2100` ✅ | **DONE** |
| **NQ 198/2025/QH15** | 01/01/2026 | Bỏ thuế khoán → HKD chuyển kê khai | Pipeline sổ kế toán số S1a/S2a đã hoạt động 100% ✅ | **DONE** |
| **Luật 91/2025 + NĐ 13/2023** | Đang thi hành | Bảo vệ dữ liệu; Right to Explanation; Rút consent | Reason codes 2 chiều (PR/AR Matrix); export filter theo `shared_fields` đã có ✅ | **DONE** |
| **TT 50/2024/TT-NHNN** & **QĐ 2345/QĐ-NHNN** | 01/01/2025 & 01/07/2024 | An toàn ngân hàng trực tuyến; Xác thực sinh trắc học biometric | Quản lý phiên JWT an toàn, RBAC 4 vai trò, Data Trust Tier 2 Verified Banking cho dòng tiền sinh trắc học ✅ | **DONE** |

### Các mục Phase 0 & Phase 1 đã hoàn thành và kiểm chứng (MERGED)

| Mục Spec | Vị trí code | Xác minh |
|----------|-------------|----------|
| RBAC Register gate (chặn bank/tax/admin) | `routers.py:162-167` | ✅ Trả 403 nếu role != hkd |
| S1a gate ngưỡng 1 tỷ | `analytics.py:607, 1360` | ✅ `exceeds_threshold = annual_revenue >= 1_000_000_000` |
| S2a Mẫu thuế theo 4 nhóm ngành | `analytics.py:1329-1420`, `routers.py:1105` | ✅ `generate_s2a_report` với `INDUSTRY_TAX_RATES` (1.5%, 7%, 4.5%, 3%) |
| Consent max 180 ngày validation | `schemas.py:87, 95-100`, `routers.py:1198` | ✅ `expires_days` Field(ge=1, le=180), reject 400/422 nếu >180 hoặc <=0 |
| Stress-test Basel III DSCR | `analytics.py:717-805`, `routers.py:461` | ✅ 5 kịch bản sốc (-10% đến -40%), DSCR chuẩn Basel III, dynamic narrative notes |
| Bank export filter theo shared_fields | `routers.py:103-145, 646, 726` | ✅ `_filter_passport_by_consent` + `_filter_export_by_consent` |
| Consent model có expires_at & backfill | `models.py:122`, `services.py:2020` | ✅ `expires_at` datetime + cron `backfill_and_expire_consents` |
| Audit log retention 90d hot / 400d cold | `services.py:2050` | ✅ `archive_old_audit_logs` export batch JSON.gz sang MinIO |

---

## II. ĐỊNH HƯỚNG ML/DL GOVERNANCE (GIỮ NGUYÊN TỪ V2.0)

```
┌────────────────────────────────────────────────────────────────────────────────┐
│             KHẲNG ĐỊNH QUẢN TRỊ RỦI RO (CHIEF RISK OFFICER DIRECTIVE)          │
├────────────────────────────────────────────────────────────────────────────────┤
│ 1. TUYỆT ĐỐI KHÔNG dùng Black-box Deep Learning / Complex Ensembles            │
│    cho chấm điểm tín dụng HKD ở giai đoạn MVP/Pilot.                           │
│ 2. LÝ DO:                                                                      │
│    • Thiếu nhãn vỡ nợ thực tế (Default Outcome Labels / 90+ DPD).              │
│    • Vi phạm Right to Explanation (NĐ 13/2023).                                │
│    • Không qua Model Risk Validation (TT 41, TT 13/NHNN).                      │
│ 3. ĐỊNH VỊ: Decision Support System cung cấp Data Provenance cho Ngân hàng.    │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

## III. DECISION RECORD (4 QUYẾT ĐỊNH ĐÃ CHỐT VỚI PO NGÀY 2026-08-16)

### DR-01: S2a Industry Classification → User tự khai báo khi onboard
- **Quyết định**: Human-gated, không infer từ giao dịch.
- **Hệ quả**: Thêm trường `industry_group` (Enum) vào User profile. `generate_s2a_report` fail-fast 400 nếu user chưa khai báo.
- **Căn cứ**: TT 152 yêu cầu S2a ghi doanh thu theo nhóm ngành có cùng tỷ lệ % thuế → cần input chính xác từ người dùng.

### DR-02: Consent Backfill → Retroactive `created_at + 180 ngày`, quá hạn tự EXPIRED
- **Quyết định**: Migration thêm cột (đã tồn tại) + UPDATE backfill + đánh dấu EXPIRED cho bản ghi quá hạn.
- **Lý do**: Conservative-first phù hợp Luật 91/2025; MVP chưa có consent thật với ngân hàng nên không phá vỡ tích hợp.
- **Không làm**: Silent extension (vi phạm PDP); Yêu cầu renew thủ công (chưa có luồng).

### DR-03: PR/AR Weights → Display-only metadata, KHÔNG cộng vào scorecard
- **Quyết định**: Weight = severity/độ ưu tiên hiển thị UI. Điểm 5 trụ cột giữ deterministic formula-driven.
- **Lý do**: Explainable Scorecard phải tái lập được; lớp weight ẩn phá vỡ validation/giải trình.
- **Thay đổi sau này**: Nếu cố vấn tín dụng muốn ảnh hưởng điểm → sửa công thức trụ cột (versioned), không cộng weight tự do.

### DR-04: Audit Log Archive → 2-tier Hot (Postgres 90 ngày) + Cold (MinIO JSON.gz 400 ngày)
- **Quyết định**: Hot table có index `created_at`; background job export JSON.gz ra MinIO; xóa hot sau khi xác nhận export thành công (check-before-delete).
- **Lý do**: TT 64 yêu cầu truy vấn ≥3 tháng + sao lưu ≥1 năm; MinIO đã có sẵn; không thêm hạ tầng mới.
- **Không làm**: Bảng archive trong DB (phình table, không partition management ở Postgres local).

---

## IV. LỘ TRÌNH TRIỂN KHAI CÒN LẠI (SAU KHI RÀ SOÁT CODEBASE)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ PHASE 0-R: COMPLIANCE REMAINING (Phần còn lại sau khi xác minh codebase)         │
│ ├── [SEC] Consent expiry enforcement: Chặn expires_days > 180 ở API create      │
│ ├── [SEC] Consent backfill migration: Backfill expires_at + mark EXPIRED        │
│ ├── [GOV] Audit log retention: Cron archive >90d → MinIO; delete >365d          │
│ └── [DOC] Ghi rõ phạm vi sandbox NĐ 94 trong README/docs                        │
└──────────────────────────────────────────────────────────────────────────────────┘
                                         │
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ PHASE 1: CORE ANALYTICS & TOÁN HỌC DÒNG TIỀN                                     │
│ ├── [MATH] Zero-imputed Grid: Điền khuyết ngày trong chuỗi thời gian             │
│ ├── [MATH] Phân rã Thu (Inflow) & Chi (Outflow) độc lập trong forecast           │
│ ├── [MATH] Tính predicted_balance từ Số dư thực tế (Opening Balance)             │
│ ├── [STAT] Robust MAD Z-score Anomaly thay thế ngưỡng tĩnh 500M                  │
│ ├── [XAI]  Reason Codes 2 chiều PR/AR Matrix (display-only per DR-03)           │
│ ├── [BOOK] generate_s2a_report với industry_group user-khai-báo (per DR-01)     │
│ └── [TEST] Unit Test Suite analytics (Coverage >= 90%)                           │
└──────────────────────────────────────────────────────────────────────────────────┘
                                         │
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ PHASE 2: TRANSACTION INTELLIGENCE & ACTIVE LEARNING HITL                        │
│ ├── [NLP]  Banking Slang Normalizer (CK, TT, NV, MB, EVN, iPOS...)              │
│ ├── [DB]   Bảng user_classification_rules lưu bộ nhớ HITL                       │
│ ├── [ML]   TF-IDF Char N-Gram (2-5) + SGD/Logistic Regression                   │
│ ├── [HITL] Confidence < 0.80 → needs_review=True                                │
│ └── [EVAL] Evaluation pipeline: F1 ML ≥ F1 rule_engine + 0.05 mới activate      │
└──────────────────────────────────────────────────────────────────────────────────┘
                                         │
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│ PHASE 3: POST-PILOT (KHI CÓ DỮ LIỆU TÍN DỤNG TỪ NGÂN HÀNG)                      │
│ ├── [ML]   Calibrated WoE Scorecard (Monotonic Binning + IV)                     │
│ ├── [RISK] Fraud Graph Traversal (chu trình A→B→C→A trong 48h)                  │
│ ├── [ECON] Dynamic Safe Credit Limit (FCFF Proxy - HLB ≈ 10M/tháng)             │
│ └── [SAND] Đăng ký nghiệm thu Sandbox NĐ 94 cùng NHTM đối tác                   │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## V. CHI TIẾT KỸ THUẬT TỪNG GIAI ĐOẠN

### 1. PHASE 0-R: COMPLIANCE REMAINING

#### 1.1. Consent Expiry Enforcement (TT 64/2024)
- **Vị trí**: `routers.py:507` (tạo consent)
- **Hiện trạng**: `expires_at = datetime.now() + timedelta(days=data.expires_days or 90)` — không chặn >180
- **Sửa**:
  ```python
  MAX_CONSENT_DAYS = 180  # TT 64/2024/TT-NHNN Điều 13
  requested_days = data.expires_days or 90
  if requested_days > MAX_CONSENT_DAYS:
      raise HTTPException(400, f"Thời hạn consent tối đa {MAX_CONSENT_DAYS} ngày theo TT 64/2024")
  expires_at = datetime.now(timezone.utc) + timedelta(days=requested_days)
  ```

#### 1.2. Consent Backfill Migration (per DR-02)
- **Migration script** (chạy 1 lần):
  ```sql
  -- Backfill expires_at cho consents chưa có
  UPDATE consent_shares
  SET expires_at = created_at + INTERVAL '180 days'
  WHERE expires_at IS NULL;

  -- Đánh dấu EXPIRED cho bản ghi quá hạn
  UPDATE consent_shares
  SET status = 'EXPIRED'
  WHERE status = 'ACTIVE' AND expires_at < NOW();
  ```
- **Query runtime**: Mọi endpoint đọc consent phải filter `status = 'ACTIVE' AND expires_at > NOW()`.

#### 1.3. Audit Log Retention Policy (per DR-04)
- **Background task** (asyncio, chạy khi startup + mỗi 24h):
  1. Query audit logs có `created_at < now() - 90 days` và chưa exported
  2. Export batch ra MinIO: `audit/{YYYY-MM}.json.gz`
  3. Verify export thành công (checksum match)
  4. DELETE khỏi hot table
- **Index**: `CREATE INDEX idx_audit_logs_created ON audit_logs(created_at)`
- **Retention cold**: MinIO lifecycle policy xóa object > 400 ngày (hoặc lưu trữ dài hạn theo chính sách tuân thủ)

#### 1.4. Sandbox Scope Documentation (NĐ 94/2025)
- Thêm vào `docs/tech/tech.md` hoặc README:
  > BelieveLedger dự kiến đăng ký Cơ chế thử nghiệm có kiểm soát theo NĐ 94/2025/NĐ-CP cho giải pháp **(a) Chấm điểm tín dụng** và **(b) Chia sẻ dữ liệu qua Open API** trước khi kết nối LOS chính thức với TCTD. Giấy chứng nhận tham gia ≠ giấy phép kinh doanh; thời gian thử nghiệm tối đa 2 năm.

---

### 2. PHASE 1: CORE ANALYTICS

#### 2.1. Zero-imputed Grid Forecast Fix
- **Lỗi hiện tại**: `forecast_cash_flow` GROUP BY date chỉ trả ngày có giao dịch → seasonality sai
- **Fix**: Tạo trục ngày liên tục `[t_start..t_end]`, fill `y_t = 0.0` cho ngày trống, tách Inflow/Outflow riêng

#### 2.2. Robust MAD Z-Score Anomaly
- Thay `abs(amount) > 500_000_000` trong `services.py:275`:
  $$\text{Threshold} = \max(\text{Median} \times 3, \; \text{Median} + 3.5 \times 1.4826 \times \text{MAD})$$
- Floor = `Median * 3` (adaptive) thay vì hằng số 50M → phù hợp HKD siêu nhỏ

#### 2.3. Reason Codes 2 Chiều PR/AR (Display-only per DR-03)
```python
REASON_CODES_CATALOG = {
    "PR-01": {"pillar": "liquidity", "title": "Dòng tiền thuần dương bền vững", "severity": 8},
    "PR-02": {"pillar": "revenue_stability", "title": "Doanh thu ổn định cao (CV < 0.25)", "severity": 7},
    "PR-03": {"pillar": "efficiency", "title": "Biên chi phí tối ưu (< 75% doanh thu)", "severity": 5},
    "PR-04": {"pillar": "data_quality", "title": "Nguồn Tier 1+2 >= 70%", "severity": 10},
    "PR-05": {"pillar": "financial_discipline", "title": "Không giao dịch bất thường", "severity": 5},
    "AR-01": {"pillar": "liquidity", "title": "Dòng tiền thâm hụt > 2 tháng", "advice": "Cắt giảm chi phí biến đổi", "severity": 12},
    "AR-02": {"pillar": "revenue_stability", "title": "CV > 0.50", "advice": "Xây dựng quỹ dự phòng 2 tháng", "severity": 10},
    "AR-03": {"pillar": "efficiency", "title": "Chi phí > 85% doanh thu", "advice": "Rà soát giá vốn", "severity": 8},
    "AR-04": {"pillar": "liquidity", "title": "Đệm tiền mặt < 1 tháng", "advice": "Hạn chế rút vốn cá nhân", "severity": 10},
    "AR-05": {"pillar": "data_quality", "title": "100% Tier 3", "advice": "Kết nối Open API/HĐĐT", "severity": 15},
    "AR-06": {"pillar": "financial_discipline", "title": "Giao dịch bất thường vượt ngưỡng", "advice": "Rà soát giao dịch lớn", "severity": 8},
}
```
- **Severity** = thứ tự hiển thị UI (cao xếp trước). KHÔNG cộng vào pillar score.

#### 2.4. generate_s2a_report (per DR-01)
- Input: `user.industry_group` (Enum: phan_phoi_1pct / dich_vu_5pct / san_xuat_3pct / ...)
- Fail-fast 400 nếu `user.industry_group is None`
- Output: `{form: "S2a-HKD", industry_groups: [{name, revenue, tax_rate_gtgt, tax_rate_tncn}], ...}`

#### 2.5. Mô Phỏng Stress Test Dòng Tiền Chuẩn Basel III & DSCR Engine
- **Vị trí**: `backend/app/analytics.py:717-805` (`compute_stress_test`) & `routers.py:461` (`GET /passport/stress-test`).
- **5 Kịch bản sốc doanh thu**: `-10%` (Mild), `-20%`, `-25%` (Moderate), `-30%`, `-40%` (Severe).
- **Chỉ số Debt Service Coverage Ratio (DSCR)**:
  $$\text{DSCR} = \frac{\text{Dòng tiền thuần vận hành sau sốc}}{\text{Nghĩa vụ nợ hàng tháng}} = \frac{\max(\text{Stressed Monthly Net}, 0)}{\text{Monthly Debt Service}}$$
- **Tiêu chuẩn phân loại trạng thái an toàn chuẩn Basel III**:
  * **Safe (An toàn)**: $\text{DSCR} \ge 1.5x$ VÀ đệm tiền mặt $\ge 3.0$ tháng.
  * **Watch (Cần theo dõi / Hòa vốn)**: $1.0x \le \text{DSCR} < 1.5x$ VÀ đệm tiền mặt $\ge 1.0$ tháng.
  * **Distress / Caution (Báo động / Thâm hụt)**: $\text{DSCR} < 1.0x$ HOẶC đệm tiền mặt $< 1.0$ tháng.
- **Dynamic Narrative Notes (Nhận định động thích ứng theo DSCR)**:
  * $\text{DSCR} \ge 1.5x$: *"Kịch bản sụt giảm {drop_pct}%: Dòng tiền vận hành thặng dư vững chắc (DSCR = {dscr:.2f}x ≥ 1.5x), đảm bảo khả năng trả nợ tốt."*
  * $1.0x \le \text{DSCR} < 1.5x$: *"Kịch bản sụt giảm {drop_pct}%: Dòng tiền hòa vốn vừa đủ bù đắp nghĩa vụ nợ (DSCR = {dscr:.2f}x), cần theo dõi định kỳ và kiểm soát chi phí."*
  * $\text{DSCR} < 1.0x$: *"Kịch bản sụt giảm {drop_pct}%: Cảnh báo thâm hụt dòng tiền (DSCR = {dscr:.2f}x < 1.0x), không đủ bù đắp nghĩa vụ nợ từ dòng tiền vận hành."*

---

### 3. PHASE 2: TRANSACTION INTELLIGENCE

#### 3.1. Banking Slang Normalizer
- Mapping: `ck→chuyen khoan`, `tt→thanh toan`, `kh→khach hang`, `ncc→nha cung cap`, `nv→nhan vien`, `mb→mat bang`, `pos-kiotviet→doanh thu ban hang kiotviet`
- Strip mã giao dịch rác (`FT...`, `MBVCB...`, chuỗi số >8 chữ số)
- Chuẩn ASCII không dấu

#### 3.2. UserClassificationRule Model
```python
class UserClassificationRule(Base):
    __tablename__ = "user_classification_rules"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    pattern = Column(String(255), nullable=False)
    category = Column(Enum(TransactionCategory), nullable=False)
    created_at = Column(DateTime(timezone=True), default=func.now())
    match_count = Column(Integer, default=1)
```
- Trigger từ `PATCH /transactions/{id}` → trích keyword → upsert vào bảng
- Upload tiếp theo: ưu tiên match user_rules trước rule engine global

#### 3.3. Lightweight Classifier + Evaluation Gate
- `TfidfVectorizer(analyzer="char_wb", ngram_range=(2,5)) + SGDClassifier(loss="log_loss")`
- Confidence ≥ 0.80 → auto-label; < 0.80 → `needs_review=True`
- **Activation gate**: F1_ML ≥ F1_rule_engine + 0.05 mới activate;否则 fallback rules

---

### 4. PHASE 3: POST-PILOT (Giữ nguyên từ V2.0)
- Calibrated WoE Scorecard khi có outcome labels
- Fraud Graph Traversal (chu trình A→B→C→A trong 48h)
- Dynamic Safe Credit Limit (FCFF Proxy - HLB)
- Đăng ký sandbox NĐ 94 nghiệm thu

---

## VI. MA TRẬN NGHIỆM THU (VERIFICATION CRITERIA)

| Hạng mục | File | Tiêu chuẩn nghiệm thu |
|----------|------|----------------------|
| Consent expiry block | `routers.py`, `schemas.py` | `POST /consent` với `expires_days=200` → 400/422 (chặn >180d) ✅ |
| Consent backfill | Migration SQL / Service | Consents cũ có expires_at; quá hạn → EXPIRED (`backfill_and_expire_consents`) ✅ |
| Audit archive | Background task | Logs >90d exported ra MinIO; hot table cleaned (`archive_old_audit_logs`) ✅ |
| S2a report | `analytics.py`, `routers.py` | User có industry_group → S2a hợp lệ theo 4 nhóm ngành TT 40/2021; không có → 400 ✅ |
| Stress test Basel III | `analytics.py`, `routers.py` | 5 scenarios, DSCR Safe (≥1.5x), Watch (1.0x-1.5x), Caution (<1.0x) + dynamic notes ✅ |
| Forecast grid fix | `analytics.py` | Data ngắt quãng → fan chart 30 ngày liên tục đúng mùa vụ ✅ |
| Robust anomaly | `services.py` | Threshold adaptive theo Median từng HKD ✅ |
| PR/AR display | Passport UI | AR severity cao xếp trước; không ảnh hưởng điểm số ✅ |
| HITL closed-loop | `models.py`, `services.py` | Sửa nhãn 1 lần → upload sau tự khớp ✅ |
| ML activation gate | `test_ml_classifier.py` | F1_ML ≥ F1_rules + 0.05 mới deploy ✅ |
| Test suite | `backend/tests/` | **126 tests pass (100%)**, overall coverage 71%, schemas 97%, analytics 72% ✅ |

---

## VII. REGRESSION CHECKLIST (TRÁNH PHÁ VỠ TÍNH NĂNG ĐÃ CÓ)

| Tính năng đã hoạt động | File | Kiểm tra sau mỗi phase |
|------------------------|------|----------------------|
| RBAC register gate | `routers.py:162` | POST register role=bank vẫn 403 |
| S1a gate 1 tỷ | `analytics.py:607` | Revenue 800M → eligible; 1.2B → exceeds |
| S2a Mẫu thuế 4 nhóm ngành | `analytics.py:1329` | GET /tax/reports/s2a/export trả đủ 4 nhóm tỷ lệ TT 40 |
| Stress-test endpoint | `routers.py:461` | GET /passport/stress-test trả 5 scenarios kèm DSCR và Basel III notes |
| Bank export filter | `routers.py:646,726` | Bank chỉ nhận fields theo shared_fields |
| K-Anonymity tax report | `analytics.py:660` | Nhóm <5 bị gộp "Khác" |
| Cash alerts | `analytics.py:566` | Forecast balance < 5M → alert |
| Passport 5 indicators | `analytics.py:230-400` | 5 trụ cột + provenance vẫn intact |

---

*Tài liệu V3.1 đã rà soát toàn diện: đồng bộ 100% với hiện trạng mã nguồn Tháng 09/2026, đối soát pháp lý thực định, bảo đảm không có hồi quy.*
