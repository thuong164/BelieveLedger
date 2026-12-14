# BelieveLedger Demo-Film: Cổng Ngân Hàng (Bank Portal)

> **Vai trong video final**: Phân đoạn 2/3 trong chuỗi trình diễn **HKD -> Ngân hàng -> Thuế**.  
> **Handoff vào**: Kết thúc phân cảnh HKD 06 (Consent Open Banking -> Vietcombank) trong [`README.md`](./README.md).  
> **Handoff ra**: Kết thúc phân cảnh Bank B06 (Phê duyệt 4-Eyes) -> mở đầu [`README.tax.md`](./README.tax.md).  
> **Mục tiêu**: Quay và render video cinema-grade 1080p60 cho Cổng Thẩm định Tín dụng (Bank Portal), chứng minh cán bộ ngân hàng nhận hồ sơ qua Scoped Consent, thẩm định FHS/DSCR, kiểm toán Merkle và phê duyệt 4-Eyes.  
> **Thời lượng**: Đúng **100 giây** (6.000 frames @ 60fps) - khoảng 1 phút 40 giây trong tổng ngân sách ~5 phút Attacker 2026.  
> **Phương án pitching**: Silent video + PO thuyết minh trực tiếp. Ngân sách lời thoại **~185 từ** (~2.1 từ/giây sau khi trừ ~12 giây nghỉ kỹ thuật).  
> **Trạng thái**: Đặc tả kịch bản & kiến trúc pipeline (cùng tiêu chuẩn HKD). Capture/Remotion Bank **chưa implement** - tái sử dụng `demo-film/` (Playwright + Remotion) với scenario/fixture riêng.

---

## 0. Ma trận Video Final (HKD -> Bank -> Tax)

| Phân đoạn | File đặc tả | Thời lượng | Frames @ 60fps | Vai trò tường thuật |
| :---: | :--- | :---: | :---: | :--- |
| **1. HKD** | [`README.md`](./README.md) | 130s | 0 - 7.799 | Minh bạch dữ liệu hộ -> ký Consent VCB |
| **2. Ngân hàng** | **File này** | 100s | 7.800 - 13.799* | Thẩm định hồ sơ Cà Phê Xanh -> phê duyệt |
| **3. Thuế** | [`README.tax.md`](./README.tax.md) | 70s | 13.800 - 17.999* | Giám sát S2a + K-Anonymity vĩ mô |
| **TỔNG** | 3 reel ghép / 1 master | **300s (5:00)** | **18.000** | Luồng khép kín: Sao kê -> Tín dụng -> Thuế |

\* Frame index tuyệt đối khi ghép master; mỗi reel vẫn render độc lập từ frame 0.

```text
[HKD 130s] --consent VCB--> [BANK 100s] --approve memo--> [TAX 70s]
     Caphe Xanh                 Vietcombank SME              Chi cục Thuế
```

---

## 1. Goal Description & Background

### Bối cảnh
Sau khi chị Lan (Hộ Cà Phê Xanh) ký ủy quyền Open Banking cho Vietcombank trong 90 ngày (TT 64/2024/TT-NHNN), video chuyển sang góc nhìn **cán bộ thẩm định SME**. Không quay lại thao tác HKD; máy quay "cắt cảnh" sang login Bank và mở đúng hồ sơ vừa nhận consent.

### Giải pháp kỹ thuật (cùng pipeline HKD)
Tái sử dụng kiến trúc đã chuẩn hóa trong `demo-film/`:

1. **Playwright Capture** (`capture/bank-scenario.spec.ts` - planned): Retina 2x, `page.clock`, in-memory mock `**/api/v1/**`, `waitForStableBoundingBox`, FFmpeg CFR 60fps, `out/bank/timeline.json`.
2. **Remotion** (`remotion/BankComposition.tsx` - planned): DirectedCamera + CurvedCursor + ClickRipple + LowerThird `[01/06]->[06/06]` + Ambient vignette; palette nhấn **teal/emerald ngân hàng** (không dùng hue 200-290 primary).
3. **GPU NVENC**: `pnpm --filter demo-film render:bank:nvenc` (planned) -> `out/believeledger-bank-demo-1080p60.mp4`.

### Persona & dữ liệu neo
| Vai | Email | Password | Ghi chú |
| :--- | :--- | :---: | :--- |
| Cán bộ VCB (camera) | `demo-vcb@believeledger.vn` | `password123` | Handoff đúng đối tác Consent HKD 06 |
| Hồ sơ thẩm định | Hộ KD Cà Phê Xanh | - | MST demo `0312345678`, FHS 30 Hạng D, DT 1.956B, thâm hụt -738M |

---

## 2. Kiến trúc hệ thống (Bank reel)

```mermaid
flowchart TD
    subgraph CoreApp ["1. BelieveLedger Frontend - Bank Portal"]
        UI["Routes: /login, /bank, /bank/profiles/:id, /bank/risk"]
        TestIDs["data-testid tối thiểu Bank (planned)"]
    end

    subgraph Capture ["2. Playwright Capture - bank-scenario"]
        PW["Chromium Retina 2x + clock"]
        Mock["Mock consent profiles + passport + stress + merkle"]
        Raw["out/bank/raw-capture.webm"]
        CFR["FFmpeg CFR 60fps"]
        TL["out/bank/timeline.json"]
    end

    subgraph Remotion ["3. Remotion BankComposition"]
        Cam["DirectedCamera + Cursor + Ripple"]
        Badge["LowerThird [B01-B06]"]
        Out["believeledger-bank-demo-1080p60.mp4"]
    end

    UI --> TestIDs --> PW
    Mock --> PW
    PW --> Raw --> CFR --> Cam
    PW --> TL --> Cam
    Cam --> Badge --> Out
```

---

## 3. Cấu trúc thư mục đề xuất (bổ sung vào `demo-film/`)

```text
demo-film/
├── README.md                 # HKD (đã có)
├── README.bank.md            # File này
├── README.tax.md             # Thuế
├── capture/
│   ├── hkd-scenario.spec.ts  # đã có
│   ├── bank-scenario.spec.ts # planned
│   └── fixtures/
│       ├── caphexanh-state.json
│       └── vcb-underwriting-state.json  # planned
├── remotion/
│   ├── HkdComposition.tsx
│   ├── BankComposition.tsx   # planned
│   └── Root.tsx              # đăng ký thêm composition BankCinemaDemo
└── out/
    ├── (hkd artifacts)
    └── bank/                 # raw + timeline + final mp4
```

---

## 4. Kịch bản 6 phân cảnh Bank (100 giây)

```text
TỔNG: 100 GIÂY | 6.000 FRAMES @ 60FPS | ~185 TỪ SPOKEN
NGUYÊN TẮC: SHOW, DON'T TELL - Consent scope, DSCR, Merkle, 4-Eyes phải nhìn thấy trên UI
NEO: Hồ sơ Hộ Cà Phê Xanh sau Consent #CNS-2026-VCB-0925
```

---

### Phân cảnh B01: Đăng nhập Vietcombank & Danh mục ủy quyền
- **Route**: `/login` -> `/bank` | **Thời lượng**: `00:00 - 00:15` (15s = Frame `0 - 899`)
- **Trọng tâm**: Segmented tab Ngân Hàng; one-click `demo-vcb`; Dashboard danh mục hồ sơ có consent active.
- **Vũ đạo**:
  - `00:00 - 00:05`: Login dark FinTech; mở demo menu; chọn **Vietcombank (Demo)**.
  - `00:05 - 00:10`: Vào `/bank`; camera 1.2x quét KPI hàng đợi thẩm định.
  - `00:10 - 00:15`: Zoom thẻ **Hộ KD Cà Phê Xanh** - badge consent còn hạn, FHS 30.
- **Lời thoại**:
  > *"Bên phía Vietcombank, hồ sơ chị Lan vừa được tiếp nhận qua ủy quyền Open Banking. Cán bộ SME nhìn thấy đúng phạm vi dữ liệu đã được chủ hộ ký số - không hơn, không kém."* *(38 từ | 00:00 - 00:14)*

---

### Phân cảnh B02: Scoped Consent & Mở hồ sơ chi tiết
- **Route**: `/bank/profiles/:id` | **Thời lượng**: `00:15 - 00:35` (20s = Frame `900 - 2099`)
- **Trọng tâm**: Chip trường được chia sẻ (`passport`, `cash_flow`, `trust_score`...); S1a/S2a **không** nằm trong scope (Scope Creep Defense từ HKD).
- **Vũ đạo**:
  - `00:15 - 00:22`: Click mở hồ sơ Cà Phê Xanh; hero hiện mã consent / ngày hết hạn 90 ngày.
  - `00:22 - 00:30`: Zoom 1.4x dải **trường được chia sẻ**; highlight trường bị mask (sổ thuế chi tiết).
  - `00:30 - 00:35`: Hold status `ready_underwriting` hoặc `risk_alert` (dòng tiền âm có lý do mùa vụ).
- **Lời thoại**:
  > *"Phạm vi chia sẻ chỉ gồm hộ chiếu tín dụng, dòng tiền và điểm tin cậy. Chi tiết sổ thuế và hóa đơn khách hàng được bảo vệ - đúng tinh thần Thông tư 64."* *(36 từ | 00:16 - 00:33)*

---

### Phân cảnh B03: Hộ chiếu FHS & Memo thẩm định một trang
- **Route**: `/bank/profiles/:id` (tab passport / finance) | **Thời lượng**: `00:35 - 00:55` (20s = Frame `2100 - 3299`)
- **Trọng tâm**: FHS 30 Hạng D không tô hồng; reason code nhập trữ nông sản; CTA **Xuất Memo PDF**.
- **Vũ đạo**:
  - `00:35 - 00:45`: Zoom radar/KPI FHS + trust; đọc reason codes chuỗi cung ứng Tây Nguyên.
  - `00:45 - 00:55`: Pan tới khối memo / nút **Xuất Memo PDF**; hover viền sáng (không bắt buộc tải file).
- **Lời thoại**:
  > *"Điểm FHS phản ánh trung thực sức khỏe 30 hạng D, kèm lý do nhập hàng mùa vụ có hóa đơn hợp lệ. Hệ thống đúc kết memo thẩm định một trang sẵn sàng cho hội đồng tín dụng."* *(38 từ | 00:36 - 00:53)*

---

### Phân cảnh B04: Stress Test Basel III & DSCR
- **Route**: cùng detail (StressTestView) | **Thời lượng**: `00:55 - 01:15` (20s = Frame `3300 - 4499`)
- **Trọng tâm**: Chip sốc doanh thu; DSCR tụt dưới 1.0; gợi ý hạn mức tuần hoàn.
- **Vũ đạo**:
  - `00:55 - 01:05`: Click chip **Sốc vừa (-25%)** (`data-testid="stress-chip--25"` nếu reuse component).
  - `01:05 - 01:15`: Camera 1.45x chỉ số DSCR 0.78 + khuyến nghị gói 100 triệu kiểm soát giải ngân.
- **Lời thoại**:
  > *"Stress test chuẩn Basel mô phỏng sụt giảm doanh thu 25 phần trăm. DSCR rơi xuống vùng cảnh báo, giúp ngân hàng định hạn mức an toàn thay vì từ chối cứng."* *(35 từ | 00:56 - 01:13)*

---

### Phân cảnh B05: Kiểm toán Merkle & Cross-Reference Matrix
- **Route**: BankMerkleAuditDrawer trên detail | **Thời lượng**: `01:15 - 01:28` (13s = Frame `4500 - 5279`)
- **Trọng tâm**: Drawer merkle / rules / matrix; SHA-256 niêm phong số liệu HKD.
- **Vũ đạo**:
  - `01:15 - 01:21`: Mở drawer kiểm toán; zoom merkle root.
  - `01:21 - 01:28`: Tab ma trận đối soát 3 chiều; copy-hash affordance (hold).
- **Lời thoại**:
  > *"Mọi con số trên memo đều có chuỗi băm Merkle đối soát được - ngân hàng kiểm chứng toàn vẹn trước khi quyết định."* *(24 từ | 01:16 - 01:27)*

---

### Phân cảnh B06: Phê duyệt 4-Eyes & Handoff Thuế
- **Route**: StickyDecisionBar | **Thời lượng**: `01:28 - 01:40` (12s = Frame `5280 - 5999`)
- **Trọng tâm**: Nút **Phê duyệt** + ConfirmationModal; toast thành công; zoom-out toàn cảnh.
- **Vũ đạo**:
  - `01:28 - 01:34`: Click Phê duyệt -> xác nhận 4-Eyes.
  - `01:34 - 01:40`: Toast / trạng thái đã duyệt; camera 1.0x; fade sang reel Thuế.
- **Lời thoại**:
  > *"Với đủ bằng chứng và kiểm soát hạn mức, hồ sơ được phê duyệt theo cơ chế bốn mắt. Tiếp theo, cùng xem góc nhìn cơ quan thuế trên cùng bộ dữ liệu đã được ủy quyền."* *(40 từ | 01:28 - 01:39)*

---

### Bảng tổng hợp Bank

| Cảnh | Route | Trọng tâm | Mốc | Frame `[start, end)` | Zoom | Từ |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **B01** | `/login` -> `/bank` | Login VCB + hàng đợi consent | 00:00-00:15 | 0-899 | 1.0-1.2x | 38 |
| **B02** | `/bank/profiles/:id` | Scoped consent chips | 00:15-00:35 | 900-2099 | 1.4x | 36 |
| **B03** | detail passport | FHS 30 + Memo PDF | 00:35-00:55 | 2100-3299 | 1.35x | 38 |
| **B04** | StressTestView | DSCR -25% | 00:55-01:15 | 3300-4499 | 1.45x | 35 |
| **B05** | Merkle drawer | Hash + matrix | 01:15-01:28 | 4500-5279 | 1.4x | 24 |
| **B06** | StickyDecisionBar | 4-Eyes approve | 01:28-01:40 | 5280-5999 | 1.0x | 40 |
| **TỔNG** | 6 cảnh | Consent -> Underwrite -> Approve | **100s** | **6.000** | 1.0-1.45x | **~211*** |

\* Bản thoại ghép ~185 từ khi PO rút gọn chỗ nghỉ; bảng trên là trần an toàn khi đọc đủ câu.

---

## 5. data-testid tối thiểu cần bổ sung (Zero-touch ngoại lệ)

| testid đề xuất | Vị trí | Lý do capture |
| :--- | :--- | :--- |
| `demo-persona-vcb` | LoginPage menuitem | Đã có pattern `demo-persona-{id}` nếu id=`vcb` |
| `bank-profile-caphe` | Thẻ hồ sơ Cà Phê Xanh | Neo click B01/B02 |
| `bank-consent-scope` | Dải chip trường chia sẻ | Zoom Scope Creep |
| `bank-memo-export` | Nút Xuất Memo PDF | B03 |
| `bank-merkle-open` | Nút mở audit drawer | B05 |
| `bank-approve` | StickyDecisionBar phê duyệt | B06 |

Reuse: `stress-chip--25` (đã có trên StressTestView).

---

## 6. Quickstart (khi đã implement)

```bash
# Frontend Vite (bắt buộc có testid mới)
pnpm --filter frontend dev

# Capture Bank
DEMO_BASE_URL=http://127.0.0.1:5173 pnpm --filter demo-film test:capture:bank

# Transcode + Remotion
ffmpeg -y -i demo-film/out/bank/raw-capture.webm -r 60 -vsync cfr demo-film/out/bank/raw-cfr-60fps.mp4
pnpm --filter demo-film studio   # chọn composition BankCinemaDemo
pnpm --filter demo-film render:bank:nvenc
```

Ghép master (sau khi có 3 MP4):

```bash
# concat demuxer: hkd + bank + tax -> believeledger-final-5min.mp4
ffmpeg -f concat -safe 0 -i demux.txt -c copy out/believeledger-final-5min-1080p60.mp4
```

---

## 7. Kỷ luật Git

- Commit atomic: `docs(demo-film): add bank portal cinema scenario readme`, sau này `feat(demo-film): bank capture scenario`, `feat(demo-film): bank remotion composition`.
- Conventional Commits; ASCII minus `-` only.
- Không sửa `frontend/` ngoài `data-testid` tối thiểu ở mục 5.
