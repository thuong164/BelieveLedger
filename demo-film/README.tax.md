# BelieveLedger Demo-Film: Cổng Cơ Quan Thuế (Tax Portal)

> **Vai trong video final**: Phân đoạn 3/3 trong chuỗi trình diễn **HKD -> Ngân hàng -> Thuế**.  
> **Handoff vào**: Kết thúc phân cảnh Bank B06 (Phê duyệt 4-Eyes) trong [`README.bank.md`](./README.bank.md).  
> **Handoff ra**: Kết thúc trình diễn sản phẩm (fade / logo BelieveLedger) - hết ngân sách 5 phút.  
> **Mục tiêu**: Quay và render video cinema-grade 1080p60 cho Cổng Thuế, chứng minh giám sát sổ S1a/S2a, Tax Readiness Score, và báo cáo vĩ mô K-Anonymity (K >= 5) tuân thủ Luật 91/2025/QH15.  
> **Thời lượng**: Đúng **70 giây** (4.200 frames @ 60fps) - khoảng 1 phút 10 giây trong tổng ~5 phút Attacker 2026.  
> **Phương án pitching**: Silent video + PO thuyết minh. Ngân sách lời thoại **~130 từ** (~2.1 từ/giây sau khi trừ ~8 giây nghỉ).  
> **Trạng thái**: Đặc tả kịch bản & kiến trúc pipeline (cùng tiêu chuẩn HKD/Bank). Capture/Remotion Tax **chưa implement**.

---

## 0. Ma trận Video Final (HKD -> Bank -> Tax)

| Phân đoạn | File đặc tả | Thời lượng | Frames @ 60fps (master) | Vai trò tường thuật |
| :---: | :--- | :---: | :---: | :--- |
| **1. HKD** | [`README.md`](./README.md) | 130s | 0 - 7.799 | Data trust + Consent VCB |
| **2. Ngân hàng** | [`README.bank.md`](./README.bank.md) | 100s | 7.800 - 13.799 | Underwriting + 4-Eyes |
| **3. Thuế** | **File này** | 70s | 13.800 - 17.999 | S2a giám sát + K-Anonymity |
| **TỔNG** | 3 reel / 1 master | **300s (5:00)** | **18.000** | Khép kín hệ sinh thái 3 cổng |

```text
[HKD 130s] --> [BANK 100s] --> [TAX 70s = REEL NÀY]
Chủ hộ ký consent     SME phê duyệt memo     Cơ quan thuế giám sát ẩn danh
```

---

## 1. Goal Description & Background

### Bối cảnh
Sau khi ngân hàng đã thẩm định và phê duyệt hồ sơ Cà Phê Xanh, video chuyển sang **cán bộ Chi cục Thuế**. Trọng tâm không phải "soi từng hóa đơn cá nhân" mà là:

1. Theo dõi nghĩa vụ sổ **S1a / S2a** khi hộ vượt ngưỡng 1 tỷ (NĐ 141/2026, TT 152/2025, NQ 198/2025).
2. Đo **Tax Readiness Score** - mức độ sẵn sàng kê khai.
3. Chứng minh báo cáo vĩ mô **K-Anonymity (K >= 5)** - không lộ MST / tên hộ.

### Giải pháp kỹ thuật
Cùng pipeline `demo-film/`:

1. **Playwright** (`capture/tax-scenario.spec.ts` - planned): mock tax dashboard / compliance / anonymous / stats.
2. **Remotion** (`remotion/TaxComposition.tsx` - planned): DirectedCamera + LowerThird `[T01-T05]`; accent **amber/ochre thuế** (ngoài dải hue 200-290).
3. **Output**: `out/believeledger-tax-demo-1080p60.mp4`.

### Persona & dữ liệu neo
| Vai | Email | Password | Ghi chú |
| :--- | :--- | :---: | :--- |
| Cán bộ thuế (camera) | `demo-tax@believeledger.vn` | `password123` | Chi cục Thuế Demo |
| Đối tượng giám sát | Hộ KD Cà Phê Xanh | - | DT 1.956B -> diện S2a, thuế F&B 4.5% |

---

## 2. Kiến trúc hệ thống (Tax reel)

```mermaid
flowchart TD
    subgraph CoreApp ["1. Frontend - Tax Portal"]
        UI["/login, /tax, /tax/compliance, /tax/reports, /tax/anonymous, /tax/stats"]
        TestIDs["data-testid Tax (planned)"]
    end

    subgraph Capture ["2. Playwright tax-scenario"]
        PW["Retina 2x + clock + mock"]
        Raw["out/tax/raw-capture.webm"]
        CFR["FFmpeg CFR 60fps"]
        TL["out/tax/timeline.json"]
    end

    subgraph Remotion ["3. TaxComposition"]
        Cam["DirectedCamera + Cursor + Ripple"]
        Badge["LowerThird [T01-T05]"]
        Out["believeledger-tax-demo-1080p60.mp4"]
    end

    UI --> TestIDs --> PW
    PW --> Raw --> CFR --> Cam
    PW --> TL --> Cam
    Cam --> Badge --> Out
```

---

## 3. Cấu trúc thư mục đề xuất

```text
demo-film/
├── README.md
├── README.bank.md
├── README.tax.md              # File này
├── capture/
│   ├── tax-scenario.spec.ts   # planned
│   └── fixtures/
│       └── tax-supervision-state.json  # planned
├── remotion/
│   └── TaxComposition.tsx     # planned
└── out/tax/
```

---

## 4. Kịch bản 5 phân cảnh Tax (70 giây)

```text
TỔNG: 70 GIÂY | 4.200 FRAMES @ 60FPS | ~130 TỪ SPOKEN
NGUYÊN TẮC: SHOW compliance S2a + readiness + K-anonymity shield (không PII trên màn hình vĩ mô)
```

---

### Phân cảnh T01: Đăng nhập Chi cục Thuế & Hàng đợi sổ sách
- **Route**: `/login` -> `/tax` | **Thời lượng**: `00:00 - 00:12` (12s = Frame `0 - 719`)
- **Trọng tâm**: Tab Quản Lý & Thuế; demo `demo-tax`; dashboard danh sách hộ đã chia sẻ sổ.
- **Vũ đạo**:
  - `00:00 - 00:05`: Login; chọn **Chi cục Thuế (Demo)**.
  - `00:05 - 00:12`: `/tax` - quét hàng đợi; dừng thẻ **Cà Phê Xanh** / badge readiness.
- **Lời thoại**:
  > *"Phía cơ quan thuế nhìn thấy các hộ đã ủy quyền sổ sách. Hồ sơ Cà Phê Xanh xuất hiện với cảnh báo vượt ngưỡng một tỷ - thuộc diện sổ S2a."* *(32 từ | 00:00 - 00:11)*

---

### Phân cảnh T02: Tax Readiness & Nghĩa vụ S2a
- **Route**: `/tax/compliance` | **Thời lượng**: `00:12 - 00:32` (20s = Frame `720 - 1919`)
- **Trọng tâm**: Chọn HKD; meter Tax Readiness; ước tính GTGT 3% + TNCN 1.5% (Nhóm 3 F&B) = 88,02 triệu.
- **Vũ đạo**:
  - `00:12 - 00:20`: Mở compliance; chọn Cà Phê Xanh + kỳ 2026-Q2.
  - `00:20 - 00:28`: Zoom 1.4x readiness meter + khối thuế ước tính S2a.
  - `00:28 - 00:32`: Hold dòng tổng thuế **88.020.000 đ** (khớp số liệu HKD cảnh 04).
- **Lời thoại**:
  > *"Hệ thống tính sẵn nghĩa vụ thuế theo tỷ lệ phần trăm doanh thu nhóm F&B, kèm điểm sẵn sàng kê khai - cán bộ không phải nhập tay từng dòng."* *(30 từ | 00:13 - 00:30)*

---

### Phân cảnh T03: Báo cáo sổ S1a/S2a chi tiết
- **Route**: `/tax/reports` | **Thời lượng**: `00:32 - 00:44` (12s = Frame `1920 - 2639`)
- **Trọng tâm**: Mở rộng dòng sổ; phân biệt S1a (miễn) vs S2a (nộp %); affordance tải JSON/PDF.
- **Vũ đạo**:
  - `00:32 - 00:38`: Expand row Cà Phê Xanh; badge `exceeds_threshold`.
  - `00:38 - 00:44`: Hover nút xuất báo cáo (không cần hoàn tất download).
- **Lời thoại**:
  > *"Báo cáo sổ được chuẩn hóa theo Thông tư 152, sẵn sàng đối chiếu khi thanh tra."* *(14 từ | 00:33 - 00:42)*

---

### Phân cảnh T04: K-Anonymity - Bảo vệ dữ liệu cá nhân
- **Route**: `/tax/anonymous` | **Thời lượng**: `00:44 - 01:00` (16s = Frame `2640 - 3599`)
- **Trọng tâm**: Badge **K >= 5**; ô bị ẩn khi nhóm < K; không hiện MST/tên trên lưới vĩ mô.
- **Vũ đạo**:
  - `00:44 - 00:52`: Zoom badge K-Anonymity + L-diversity.
  - `00:52 - 01:00`: Quét bảng vùng/ngành; highlight ô `suppressed`.
- **Lời thoại**:
  > *"Báo cáo vĩ mô tuân thủ Luật bảo vệ dữ liệu cá nhân: mọi nhóm dưới năm hộ bị ẩn - thuế thấy xu hướng ngành, không soi từng chủ hộ."* *(33 từ | 00:45 - 00:58)*

---

### Phân cảnh T05: Thống kê vĩ mô & Kết thúc trình diễn
- **Route**: `/tax/stats` | **Thời lượng**: `01:00 - 01:10` (10s = Frame `3600 - 4199`)
- **Trọng tâm**: Biểu đồ ngành / địa bàn; zoom-out; logo / fade out 5 phút.
- **Vũ đạo**:
  - `01:00 - 01:06`: Camera 1.25x chart phân bố ngành (F&B, nông sản, bán lẻ).
  - `01:06 - 01:10`: Zoom-out 1.0x; fade BelieveLedger.
- **Lời thoại**:
  > *"Từ hộ kinh doanh đến ngân hàng rồi cơ quan thuế - một nguồn sự thật dữ liệu, ba góc nhìn thể chế. Xin cảm ơn Ban Giám khảo."* *(28 từ | 01:00 - 01:09)*

---

### Bảng tổng hợp Tax

| Cảnh | Route | Trọng tâm | Mốc | Frame `[start, end)` | Zoom | Từ |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **T01** | `/login` -> `/tax` | Login + hàng đợi sổ | 00:00-00:12 | 0-719 | 1.0-1.2x | 32 |
| **T02** | `/tax/compliance` | Readiness + thuế S2a 88.02M | 00:12-00:32 | 720-1919 | 1.4x | 30 |
| **T03** | `/tax/reports` | Expand sổ / xuất báo cáo | 00:32-00:44 | 1920-2639 | 1.3x | 14 |
| **T04** | `/tax/anonymous` | K >= 5 shield | 00:44-01:00 | 2640-3599 | 1.35x | 33 |
| **T05** | `/tax/stats` | Macro chart + đóng màn | 01:00-01:10 | 3600-4199 | 1.0-1.25x | 28 |
| **TỔNG** | 5 cảnh | Giám sát -> Ẩn danh -> Kết | **70s** | **4.200** | 1.0-1.4x | **~137** |

---

## 5. data-testid tối thiểu cần bổ sung

| testid đề xuất | Vị trí | Lý do |
| :--- | :--- | :--- |
| `demo-persona-tax` | LoginPage (id=`tax`) | Pattern sẵn có |
| `tax-hkd-caphe` | Thẻ/hàng Cà Phê Xanh trên `/tax` | Neo T01 |
| `tax-readiness-meter` | Compliance readiness | Zoom T02 |
| `tax-s2a-estimate` | Khối thuế ước tính | Khớp số 88.02M |
| `tax-report-row-caphe` | Reports expand row | T03 |
| `tax-k-badge` | Badge K >= 5 | T04 |
| `tax-suppressed-cell` | Ô bị ẩn | Chứng minh K-anonymity |

---

## 6. Quickstart (khi đã implement)

```bash
pnpm --filter frontend dev

DEMO_BASE_URL=http://127.0.0.1:5173 pnpm --filter demo-film test:capture:tax

ffmpeg -y -i demo-film/out/tax/raw-capture.webm -r 60 -vsync cfr \
  demo-film/out/tax/raw-cfr-60fps.mp4

pnpm --filter demo-film studio    # composition TaxCinemaDemo
pnpm --filter demo-film render:tax:nvenc
```

---

## 7. Checklist ghép video final 5:00

1. Render 3 file:
   - `believeledger-hkd-demo-1080p60.mp4` (130s)
   - `believeledger-bank-demo-1080p60.mp4` (100s)
   - `believeledger-tax-demo-1080p60.mp4` (70s)
2. Concat CFR đồng bộ 60fps, codec h264 yuv420p.
3. Kiểm tra handoff lời thoại:
   - HKD 06 kết: *"...Tiếp theo, hãy cùng xem phía Ngân hàng..."*
   - Bank B06 kết: *"...cùng xem góc nhìn cơ quan thuế..."*
   - Tax T05 kết: *"...Xin cảm ơn Ban Giám khảo."*
4. PO luyện nhịp 249 + ~185 + ~130 từ trên sandbox mic (tổng ~560 từ / 5 phút ≈ 1.9 từ/giây có nghỉ).

---

## 8. Kỷ luật Git

- `docs(demo-film): add tax portal cinema scenario readme`
- Sau này tách commit capture / remotion riêng.
- ASCII minus only; zero-touch frontend ngoài testid mục 5.
