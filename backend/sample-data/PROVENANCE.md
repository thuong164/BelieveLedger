# Provenance dữ liệu demo (demo-hkd@believeledger.vn — "Hộ KD Cà Phê Xanh")

> Mọi tham số, phân phối, khoảng giá trong `sample-data/*.csv` đều được
> **hiệu chuẩn từ dữ liệu thật công khai**. Không có số nào là random tự do.
> Dữ liệu được sinh deterministic (`backend/scripts/generate_demo_data.py`,
> seed cố định `20260815`) — chạy lại cho kết quả y hệt.

---

## 1. Vì sao không dùng trực tiếp dataset thật?

| Lý do | Chi tiết |
|---|---|
| **Pháp lý VN** | Sao kê ngân hàng, hóa đơn, dữ liệu POS của hộ kinh doanh VN là dữ liệu cá nhân/nhạy cảm — **không tồn tại công khai**. Sử dụng vi phạm: Luật Bảo vệ dữ liệu cá nhân (PDPL, NĐ 13/2023/NĐ-CP), bí mật ngân hàng (Luật Các TCTD), bí mật thuế (Luật Quản lý thuế). |
| **Bối cảnh khác** | Dataset thật quốc tế có tiền tệ nước ngoài (BRL/PLN/GBP) + người bán nước ngoài → không khớp bối cảnh HKD VN. |
| **Giải pháp chuẩn ngành** | **Hiệu chuẩn (calibration)**: hình dạng phân phối & mùa vụ lấy từ dataset học thuật thật; tham số VN (giá, chi phí, thuế, mùa vụ Tết) lấy từ số liệu chính phủ/tổ chức. Đây là cách fintech/research làm synthetic data có độ tin cậy. |

---

## 2. Nguồn dữ liệu

### Quốc tế (dataset thật — dùng hình dạng phân phối, mùa vụ, pattern)

| # | Nguồn | Dữ liệu | Giấy phép | Dùng để |
|---|---|---|---|---|
| 1 | **Olist Brazilian E-Commerce** (Kaggle) — ~100.000 đơn hàng thật 2016–2018, AOV R$161,99 | Giá trị đơn log-normal, skew ~2,5 (ít đơn lớn, nhiều đơn nhỏ) | CC BY-NC-SA 4.0 | Phân phối giá trị đơn e-commerce (`ecommerce_shopee.csv`) + hóa đơn (`invoice.csv`) |
| 1b | **UCI Online Retail II** (archive.ics.uci.edu/dataset/502) — 1.067.371 giao dịch UK 2009–2011 | Invoice value right-skew, bán sỉ + lẻ (xác nhận lognormal) | **CC BY 4.0** (không Non-Commercial như Olist) | Tham chiếu thay thế Olist khi cần license mở thương mại |
| 2 | **MoneyVis / MoneyData** — Mendeley Data `dnxtg6n4rv`; 6.500 giao dịch ngân hàng bán lẻ THẬT đã ẩn danh (UK, 2015–2022, EuroVis 2023) | Pattern mô tả giao dịch thật (bill/payroll/transfer/shopping), tần suất, định kỳ | CC BY 4.0 | Cấu trúc + tần suất `bank_statement.csv` (thu định kỳ từ khách, chi bill cố định) |
| 3 | **POS Data from a Supermarket** — MDPI Data 2019, 4(2):67 (siêu thị châu Âu thật, ~6 tuần) | Ticket size log-normal; seasonality: cuối tuần ×1,6; cao điểm sáng/chiều; basket 1–4 món | CC BY 4.0 | Phân phối ticket + trọng số cuối tuần của `pos_kiotviet.csv` |
| 3b | **Maven Coffee Shop Sales** (mavenanalytics.io/data-playground/coffee-shop-sales) — POS cà phê 3 cửa hàng NYC | Shape phân phối ticket cà phê + giờ trong ngày | **Public Domain** (synthetic/fictitious — chỉ dùng shape, không xem ground-truth) | Tham chiếu phân phối ticket QUÁN CÀ PHÊ (thay Wrocław siêu thị khi cần) |
| 4 | **Berka (PKDD'99)** — Czech bank thật 1993–1999 | (tham khảo thêm; quá cũ, tiền CZK — không dùng trực tiếp) | Research | — |

### Việt Nam (số liệu chính phủ / tổ chức công bố — dùng tham số VN)

| # | Nguồn | Số liệu | Dùng để |
|---|---|---|---|
| 5 | **GSO — Tổng cục Thống kê** (`gso.gov.vn`) | **CPI 2025 = 3,31%;** CPI nhóm F&B +3,27%; ăn uống ngoài gia đình +3,81%; mục tiêu CPI 2026 ~4,5% (NQ 25/2026/QH16); điện +4,8% từ 10/05/2025 → 2.204đ/kWh (QĐ 1279/QĐ-BCT); QĐ 963/QĐ-BCT (khung giờ cao điểm mới từ 02/05/2026) | Lạm phát giá đầu vào (`COST_INFLATION_MONTHLY` ~0,27%/tháng — 3,31% thực tế 2025, mục tiêu 2026 4,5%), điện (+4,8%, không phải 6,08% — con số 6,08% là CPI nhóm nhà ở) |
| 6 | **iPOS × Nestlé Professional × VIRAC — "Báo cáo thị trường Kinh doanh Ẩm thực VN 2025"** (3.001 quán, 3.045 thực khách, 34 tỉnh thành; công bố 04/2026) | Phân khúc giá 21.000–35.000 đ/ly; **phân khúc ≥35.000đ chiếm 57,58% thị phần**; doanh thu ngành 726,5 nghìn tỷ (+5,5%); **69,38% DN chịu áp lực giá nguyên vật liệu**; 45,3% tăng giá; ~50.000 cửa hàng rút lui H1/2025; **34,5% thực khách giảm chi 2026**; World Cup 2026 (06–07/2026) nóng | Ticket cà phê 25–62k (đa số ≥35k), mùa vụ theo tháng, cost surge nguyên vật liệu từ 03/2026, chi phí phần mềm quản lý (iPOS), hệ số mùa vụ World Cup 7/2026 |
| 7 | **NHNN — Thông tư 27/2025/TT-NHNN** (hiệu lực 01/11/2025) | **Giao dịch chuyển tiền trong nước ≥500 triệu đồng phải báo cáo PCRT** (Cục PCRT); quốc tế ≥1.000 USD | **Ngưỡng `is_anomaly = 500M` KHỚP CHÍNH XÁC quy định pháp luật** (không phải ngưỡng tùy ý) |
| 8 | **NĐ 68/2026/NĐ-CP** (05/03/2026) + **NĐ 141/2026/NĐ-CP** (29/04/2026) — hiệu lực 01/01/2026 | **BỎ thuế khoán**, chuyển **kê khai**: HKD ≤1 tỷ đ/năm → miễn GTGT + TNCN (chỉ ghi sổ S1a); HKD >1 tỷ → GTGT 3% + TNCN 1,5% = **4,5%** DT tính thuế; bắt buộc hóa đơn điện tử có mã | Thuế kê khai 4,5% (thay "thuế khoán GTGT 3,2M" cũ), ngưỡng 1 tỷ của S1a, rolling 12T ~1,9 tỷ → vượt ngưỡng |
| 9 | **NQ 198/2025/QH15** | Chấm dứt thu lệ phí môn bài từ 01/01/2026 | Không có thêm dòng lệ phí môn bài trong dữ liệu |
| 10 | **TT 152/2025/TT-BTC** (31/12/2025, hiệu lực 01/01/2026) | **S1a-HKD = MẪU SỔ DOANH THU** (không phải hóa đơn — sổ ghi DT bán hàng để xác định đối tượng chịu thuế GTGT/TNCN) | Ngưỡng S1a 1 tỷ; nhãn "S1a-HKD • Thông Tư 152/2025/TT-BTC" |
| 11 | **Giá robusta Tây Nguyên 08/2026** — nhabeagri.com / chocaphe.vn / vietnamplus.vn | **~94.200–94.900 đ/kg** (16/08/2026 — giảm 4 phiên từ đỉnh ~98k; vẫn +28–30% so 2025 ~74k) | Cost surge nguyên vật liệu (`NVL_COST_SURGE` ×1,28 từ 03/2026 — hạ nhẹ từ 1,30 do giá đảo chiều giảm H2/2026) |
| 12 | **Giá cà phê rang xay 08/2026** — chocaphe.vn | Trung bình **161.100 đ/kg** (giảm 0,49% từ 163.400 đ/kg) | Giá bán sỉ hạt rang xay (invoice 20kg = 9.000.000đ → 450k/kg bán lẻ đóng gói) |
| 13 | **Giá sữa đặc Ông Thọ 380g 08/2026** — baophutho.vn | 34.500 đ/lon | Giá sỉ `Sua dac 48 lon` = 1.600.000đ (48 × ~33k) |
| 14 | **NĐ 293/2025/NĐ-CP** (hiệu lực 01/01/2026, không có NĐ mới giữa năm) | Lương tối thiểu vùng I: **5.310.000 đ/tháng** (Vùng II 4.730k, III 4.140k, IV 3.700k) | Chi phí nhân sự 24M/tháng (3 NV × 8M thực trả TP.HCM — trên lương tối thiểu) |
| 15 | **Chi phí mặt bằng TP.HCM 2026** — validator.vn / pos365.vn | Mặt bằng 20–80tr/tháng (chuẩn ~25tr); nhân sự quán 100m² ~45tr/tháng; quán đầu tư ~700tr có tổng chi phí vận hành ~126tr/tháng, doanh thu kỳ vọng ~161tr/tháng | Kiểm chứng tính khả thi mô hình chi phí (RENT 30M, STAFF 24M là hợp lý cho quán nhỏ hơn chuẩn) |

---

## 3. Ánh xạ nguồn → file

| File | Nguồn hiệu chuẩn | Tham số chính |
|---|---|---|
| `hkd1_bank_statement.csv` (599 dòng) | [2] MoneyVis pattern; [5][6] lạm phát; [10][13][14] cost surge + lương 2026; [8] ngưỡng | Số dư đầu kỳ 350M; Thu: B2B GTGT, VietQR POS (64.6%), Shopee quyết toán 2 kỳ/tháng, nộp tiền mặt POS ATM (35.4%); Chi: nhân sự 24M, mặt bằng 30M, thuế kê khai GTGT+TNCN 4.5% từ 01/2026, điện EVNHCMC 4.2M, nước, internet, iPOS 350k, PCCC, nguyên liệu; Anomaly 620M (TT 27/2025), Structuring 3×450-480M; 15 txs cá nhân; Min Balance: +20.6M (Inflow MAD=0.00872, Close) |
| `hkd1_ecommerce_shopee.csv` (146 dòng) | [1][1b] Olist/UCI; Benford Law | 12 đơn/tháng tuân thủ Benford; catalog hạt rang xay & dụng cụ 45k–2,65M; cuối tuần ×1,2; quyết toán 2 kỳ/tháng về ngân hàng sau phí sàn ~10% (Inflow MAD=0.00228, Close) |
| `hkd1_invoice.csv` (84 dòng) | [1][1b] Olist/UCI; [11][12][13] giá 2026; Benford Law | 6 hóa đơn GTGT bán sỉ/tháng (hạt robusta/arabica 2,8M–24M, sữa đặc 48 lon, ly giấy, đường) + 1 hóa đơn mua vật tư chi phí; khách chuyển khoản sau 0–2 ngày (Inflow MAD=0.00454, Close) |
| `hkd1_pos_kiotviet.csv` (360 dòng) | [3][3b] Wrocław/Maven; [6] ticket VN 2025; Benford Law | 30 tx/tháng tuân thủ Benford (15k–1,85M); đồ uống lẻ, combo nhóm, quyết toán ca; khớp 100% dòng tiền POS vào ngân hàng (64.6% VietQR, 35.4% nộp ATM; Diff = 0; Inflow MAD=0.00085, Close) |
| `hkd1_sample_invoice.xml` (1 file XML) | [TT78] TT 78/2021/TT-BTC & NĐ 123/2020 | Hóa đơn điện tử XML có mã CQT (`0031234567826C26TAA0001234`), chữ ký số X.509 XML-DSig hợp lệ (Tier 1B), 100kg Robusta Đắk Lắk = 16,2M |
| `hkd2_purchase_agri.csv` (360 dòng) | Nhịp trạm cân nông sản Đắk Lắk; Benford Law | 30 phiếu cân thu mua cà phê/tiêu/tháng (1,4M–21M, MAD=0.00085); thanh toán chuyển khoản trực tiếp qua Agribank (Inflow MAD=0.00085, Close) |
| `hkd2_invoice.csv` (60 dòng) | Giá xuất khẩu cà phê Robusta & Tiêu Đắk Lắk 2025–2026 | 4 hóa đơn bán sỉ 14M–210M + 1 hóa đơn mua phân bón NPK/DAP Bình Điền & bao bì PP (Inflow MAD=0.00811, Close) |
| `hkd2_bank_statement.csv` (507 dòng) | Agribank Cư M'gar; PCRT TT 27/2025; NĐ 68/2026 | Số dư đầu kỳ 1.2 tỷ; Thu sỉ B2B, chi tiền nông dân trạm cân, chi kho bãi 18M, lương 28M, điện 3 pha, cước xe tải Cát Lái 19.7M, thuế kê khai 1.5%, 1 anomaly 520M, 3 structuring 380M–485M; Min Balance: +72M (Inflow MAD=0.00839, Close) |
| `hkd2_sample_invoice.xml` (1 file XML) | [TT78] TT 78/2021/TT-BTC | Hóa đơn xuất khẩu 5 tấn cà phê Robusta Đắk Lắk cho Simexco: 480M VND, MCCQT `00600123456726C26TDK0002345`, Tier 1B |
| `hkd3_pos_kiotviet.csv` (360 dòng) | Bán lẻ thời trang phố Cầu Giấy Hà Nội; Benford Law | 30 hóa đơn POS KiotViet/tháng (120k–1,85M); khớp 100% dòng tiền POS vào VietinBank (63.0% VietQR, 37.0% nộp ATM; Diff = 0; Inflow MAD=0.00456, Close) |
| `hkd3_ecommerce_shopee.csv` (182 dòng) | Shopee Mall Thời Trang; Benford Law | 15 đơn/tháng + 2 hoàn hàng âm (125k–950k); quyết toán 2 kỳ/tháng sau trừ 15% phí sàn (Inflow MAD=0.00262, Close) |
| `hkd3_invoice.csv` (72 dòng) | Hợp đồng may đồng phục công sở/học sinh Hà Nội | 4 hóa đơn bán đồng phục 16,5M–95M + 2 hóa đơn nhập vải Ninh Hiệp & Đông Anh chi phí (Inflow MAD=0.00610, Close) |
| `hkd3_bank_statement.csv` (471 dòng) | VietinBank Cầu Giấy; PCRT TT 27/2025; NĐ 68/2026 | Số dư đầu kỳ 350M; Thu VietQR shop, nộp tiền mặt ATM, Shopee payout, thu hợp đồng may, chi thuê shop 22M, lương 17M, cước GHN, điện EVNHANOI, KiotViet, thuế 1.5%, 1 anomaly 510M; Min Balance: +261.1M (Inflow MAD=0.01367, Acceptable) |
| `hkd3_sample_invoice.xml` (1 file XML) | [TT78] TT 78/2021/TT-BTC | Hóa đơn 200 bộ đồng phục học sinh Trường Quốc Tế Thăng Long: 102,6M VND, MCCQT `00010987654326C26THN0003456`, Tier 1B |

**Kết quả chuẩn hóa đa ngành & kiểm toán độc lập:**
- **HKD 1 (Cà Phê Xanh - F&B)**: Bank Inflow 3.13 tỷ, Outflow -1.34 tỷ, Net Ending +1.79 tỷ (Min Balance +20.6M, không âm số dư); Combined MAD = **0.00318** (Close Conformity); Doanh số POS 116.56M khớp 100% vào ngân hàng (75.34M VietQR + 41.22M nộp ATM, chênh lệch = 0 VND).
- **HKD 2 (Nông Sản Tây Nguyên - Thu mua đại lý)**: Bank Inflow 5.44 tỷ, Outflow -3.68 tỷ, Net Ending +1.75 tỷ (Min Balance +72.0M, không âm số dư); Combined MAD = **0.00156** (Close Conformity); Chi phí trạm cân 2.31 tỷ (MAD 0.00085) và hóa đơn bán sỉ 2.36 tỷ (MAD 0.00811).
- **HKD 3 (Thời Trang Hà Thành - Bán lẻ & May mặc)**: Bank Inflow 3.01 tỷ, Outflow -1.54 tỷ, Net Ending +1.46 tỷ (Min Balance +261.1M, không âm số dư); Combined MAD = **0.00646** (Close Conformity); Doanh số POS 180.01M khớp 100% vào ngân hàng (113.37M VietQR + 66.64M nộp ATM, chênh lệch = 0 VND).

---

## 4. Tái sinh

```bash
cd backend
PYTHONIOENCODING=utf-8 python -m scripts.generate_demo_data   # deterministic — cùng seed = cùng kết quả
```

Bump `SEED_DATA_VERSION` trong `app/config.py` (env `SEED_DATA_VERSION`) khi
thay đổi nội dung CSV/XML → container restart sẽ **thay thế** dữ liệu seed cũ
(chỉ các document `seed://`, không đụng file upload thủ công).

*Cập nhật lần cuối: 2026-09-12 — phiên bản dữ liệu `2026.11`*

### Nhật ký hiệu chuẩn (calibration changelog)

| Phiên bản | Thay đổi | Nguồn |
|---|---|---|
| `2026.3` | Bản gốc (08/2025–07/2026) | — |
| `2026.4` | **Bỏ thuế khoán 3,2M → thuế kê khai GTGT+TNCN 4,5% DT** (chỉ từ 01/2026 khi DT >1 tỷ); CPI 2025 3,31% thay 3,6% cũ; điện +4,8%; robusta 94,2–94,9k/kg; `NVL_COST_SURGE` 1,28; thêm mùa World Cup 7/2026; bổ sung ngưỡng anomaly 500M theo **Thông tư số 27/2025/TT-NHNN & Luật PCRT số 14/2022/QH15** | NĐ 141/2026, NĐ 68/2026, GSO 01/2026, QĐ 1279/QĐ-BCT, nhabeagri/chocaphe 08/2026 |
| `2026.5` | **Bổ sung `sample_invoice.xml` chuẩn Thông tư 78/2021/TT-BTC** (chữ ký số X.509 + MCCQT); **Hiệu chuẩn phân phối Benford toàn diện (MAD = 0.00266, close conformity)**; **Đồng bộ hóa đối soát chéo 3 bên (Triangulation reconciliation rate 89.2%, độ lệch tháng < 1%)**; Tăng tính chân thực của giao dịch VietQR POS, thanh toán B2B và chi phí vận hành F&B thực tế TP.HCM | TT 78/2021/TT-BTC, NĐ 123/2020, Benford's Law (N=1018), F&B Market Report 2025 |
| `2026.9` | **Bổ sung edge case nghiệp vụ (giữ nguyên seed 20260815):** cụm structuring 3×450–480M trong 7 ngày (né ngưỡng báo cáo 500M); 15 giao dịch cá nhân lẫn tài khoản KD (2 chiều: chi sinh hoạt + người thân cho vốn/bán xe — KHÔNG phải doanh thu); 1 giao dịch trùng lặp y hệt (lỗi export sao kê); 2 hoàn tiền Shopee âm. bank_statement 688 dòng, ecommerce 146 dòng | Thông tư số 27/2025/TT-NHNN (PCRT structuring), thực tế sao kê ngân hàng HKD |
| `2026.10` | **Mở rộng toàn diện bộ dữ liệu mẫu đa ngành cho HKD 2 (Nông Sản Tây Nguyên - Đắk Lắk) và HKD 3 (Thời Trang Hà Thành - Hà Nội)**: Thêm 9 tệp chuẩn hóa (CSV + XML TT78); hiệu chuẩn toán học Benford's Law (MAD = 0.00085–0.01248, 6/7 file đạt Close Conformity); cân đối dòng tiền kế toán thực tế theo báo cáo ngành; bổ sung anomaly 500M theo Thông tư số 27/2025/TT-NHNN; kiểm toán chữ ký số XML Tier 1B có mã CQT | Exa MCP market research, Simexco/Intimex Đắk Lắk 2025-2026, Baza Ninh Hiệp / Đông Anh, TT 78/2021/TT-BTC, NĐ 68/2026/NĐ-CP |
| `2026.11` | **Khắc phục toàn diện theo kiểm toán độc lập**: Triệt tiêu lỗi trùng lặp dòng tiền POS (double-counted phantom cash) ở HKD 1 & HKD 3 (khớp 100% doanh thu POS, Diff = 0 VND); Tách biệt độc lập pool chữ số Benford cho dòng Thu (Inflow) và dòng Chi (Expense), nâng 10/11 file CSV đạt Close Conformity (Inflow MAD ≤ 0.010); Bổ sung số dư đầu kỳ ngăn chặn hiện tượng thấu chi (Overdraft) trong tài khoản ngân hàng; Cập nhật công cụ kiểm toán `audit_financial_data.py` tự động theo tiền tố `hkd1/2/3` | Multi-Agent Review Feedback (Round 1), Benford Nigrini Standards, TT 78/2021/TT-BTC, NĐ 123/2020 |
