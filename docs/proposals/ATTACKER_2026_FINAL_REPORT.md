# ĐỀ ÁN DỰ THI CHUNG KẾT CUỘC THI KHỞI NGHIỆP ĐỔI MỚI SÁNG TẠO ATTACKER 2026
## BELIEVELEDGER — NỀN TẢNG QUẢN TRỊ DỮ LIỆU DÒNG TIỀN & XÁC THỰC TÍN DỤNG CHO HỘ KINH DOANH CÁ THỂ VIỆT NAM

- **Đơn vị dự thi**: Đội ngũ Sáng lập Dự án BelieveLedger (SoTinAI)
- **Cuộc thi**: ATTACKER 2026 — Cuộc thi Tìm kiếm Ý tưởng Khởi nghiệp Đổi mới Sáng tạo & Công nghệ Tài chính
- **Hạng mục**: Fintech & Financial Data Infrastructure
- **Thời gian hoàn thiện**: Tháng 08/2026
- **Trạng thái tài liệu**: Báo cáo Đề án Vòng 3 (Chung kết Toàn quốc)

---

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   TỔNG QUAN ĐỀ ÁN BELIEVELEDGER                                 │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│ • Mục tiêu: Chuẩn hóa dữ liệu dòng tiền, hỗ trợ lập sổ kế toán và cung cấp báo cáo thẩm định     │
│   dòng tiền minh bạch cho Hộ kinh doanh cá thể.                                                 │
│ • Thị trường mục tiêu: Phân khúc Hộ kinh doanh kê khai > 1 tỷ đồng và mạng lưới Đại lý Thuế.     │
│ • Công nghệ cốt lõi: Thuật toán đối soát 3 bên O(N), Phân tầng dữ liệu mỏ neo, Mã băm SHA-256.  │
│ • Đo lường giả lập (Controlled Simulation): Tiết kiệm thời gian lập sổ và hỗ trợ sơ duyệt nhanh.│
│ • Lộ trình Doanh thu: GĐ 1 Đại lý Thuế -> GĐ 2 HKD Pro -> GĐ 3 Phí dịch vụ xác minh Ngân hàng. │
│ • Kịch bản Tài chính: Chấp nhận đầu tư mở rộng trong giai đoạn đầu, không thổi phồng hòa vốn.    │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 1. BỐI CẢNH PHÁP LÝ & VẤN ĐỀ THỰC TIỄN (EXECUTIVE SUMMARY & CONTEXT)

### 1.1. Tên Đề án
**BelieveLedger: Nền tảng Quản trị Dữ liệu Dòng tiền, Lập Sổ Kế toán Tự động và Hỗ trợ Thẩm định Tín dụng cho Hộ Kinh Doanh Cá Thể.**

### 1.2. Bối cảnh Chính sách & Thể chế Năm 2026
Thị trường hộ kinh doanh tại Việt Nam đang bước vào giai đoạn chuyển đổi số bắt buộc về kế toán và thuế:
- **Nghị quyết 198/2025/QH15** của Quốc hội chính thức bãi bỏ hình thức Thuế khoán từ ngày **01/01/2026**, chuyển sang cơ chế tự khai tự nộp dựa trên dòng tiền số thực tế.
- **Nghị định số 141/2026/NĐ-CP** nâng ngưỡng doanh thu không chịu thuế GTGT & TNCN lên **1 tỷ đồng/năm**. Với khoảng 2,56 triệu hộ dưới 1 tỷ, Sổ S1a-HKD đóng vai trò là chứng cứ chứng minh chưa vượt ngưỡng để được miễn thuế hợp pháp. Với hộ trên 1 tỷ, bắt buộc áp dụng Hóa đơn điện tử máy tính tiền và Sổ S2a-HKD theo tỷ lệ %.
- **Thông tư số 152/2025/TT-BTC** và **Thông tư số 40/2021/TT-BTC** của Bộ Tài chính ban hành chế độ kế toán mới cho hộ kinh doanh từ 01/01/2026 (thay thế Thông tư 88/2021/TT-BTC), quy định Mẫu S1a-HKD (doanh thu miễn thuế <= 1 tỷ) và Mẫu S2a-HKD (tính thuế theo tỷ lệ % doanh thu > 1 tỷ theo 4 nhóm ngành).
- **Thông tư số 64/2024/TT-NHNN** của Ngân hàng Nhà nước quy định tiêu chuẩn kỹ thuật triển khai giao diện lập trình ứng dụng mở (Open API), tạo tiền đề kết nối dữ liệu có sự đồng thuận của khách hàng.
- Sự phổ biến của thanh toán qua mã VietQR, máy POS và các sàn thương mại điện tử (Shopee, TikTok Shop, Grab) đã đưa tỷ lệ giao dịch không dùng tiền mặt của hộ kinh doanh đô thị lên trên 70%.

### 1.3. Vấn đề Thực tiễn của 3 Nhóm Đối tượng
1. **Hộ kinh doanh cá thể:** Dòng tiền phân mảnh trên nhiều tài khoản cá nhân, ví điện tử và sàn TMĐT. Chủ hộ gặp khó khăn trong việc ghi chép sổ sách kế toán theo quy định mới, đồng thời khó tiếp cận vốn ngân hàng do thiếu báo cáo tài chính chuẩn mực và tài sản thế chấp.
2. **Đại lý thuế & Kế toán dịch vụ:** Mỗi kế toán viên chỉ quản lý được 25–30 hộ kinh doanh do phải nhập liệu thủ công từ nhiều nguồn sao kê và hóa đơn khác nhau, dẫn đến quá tải khi số lượng hộ chuyển sang kê khai tăng nhanh.
3. **Ngân hàng thương mại:** Chi phí thẩm định thực địa (On-site visit) cho các khoản vay nhỏ (50–300 triệu đồng) quá cao, thời gian xử lý hồ sơ kéo dài (14–21 ngày) và thiếu công cụ đối soát dữ liệu tin cậy để thẩm định tín chấp.

---

## 2. GIẢI PHÁP BELIEVELEDGER & KIẾN TRÚC KỸ THUẬT CỐT LÕI (SOLUTION & ARCHITECTURE)

### 2.1. Sơ đồ Tổng thể Hệ thống

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                             SƠ ĐỒ TỔNG THỂ HỆ THỐNG BELIEVELEDGER                               │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                 │
│  [DỮ LIỆU ĐẦU VÀO ĐA NGUỒN]                                                                     │
│  ┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────────────────────┐   │
│  │ Open Banking / eBank  │  │ Hóa Đơn Điện Tử XML   │  │ POS (KiotViet/iPOS) & Sàn TMĐT     │   │
│  │ (Sao kê, Open API)    │  │ (Có chữ ký số CQT)    │  │ (Shopee, Grab, TikTok Shop)        │   │
│  └───────────┬───────────┘  └───────────┬───────────┘  └─────────────────┬──────────────────┘   │
│              │                          │                                │                      │
│              └──────────────────────────┼────────────────────────────────┘                      │
│                                         ▼                                                       │
│  ┌───────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                     BELIEVELEDGER DATA TRUST & RECONCILIATION ENGINE                      │   │
│  │                                                                                           │   │
│  │  1. Ingestion & Non-Revenue Filter: Chuẩn hóa dữ liệu, bóc tách chuyển khoản nội bộ/vay cá nhân│
│  │  2. Batch Settlement Aggregator: Gom nhóm quyết toán sàn TMĐT/POS & khấu trừ phí dịch vụ   │
│  │  3. Anchor Principle & Tiering: Phân tầng Tier 1A (Bank), 1B (XML CQT), 2 (POS), 3 (Self) │
│  │  4. Triangulation Engine O(N): Đối soát 3 bên qua 2D Inverted Index Hashing               │
│  │  5. Anomaly Shield: Benford's Law (MAD), Kiểm tra chữ ký số XML, Phát hiện lệch số liệu    │
│  │  6. Stress-Test Simulator: Mô phỏng 3 kịch bản sụt giảm doanh thu (-10%, -25%, -40%)      │
│  │  7. Immutable Audit Trail: Chuỗi mã băm SHA-256 cho từng chỉ số tài chính                 │
│  └──────────────────────────────────────┬────────────────────────────────────────────────────┘   │
│                                         │                                                       │
│              ┌──────────────────────────┴────────────────────────┐                              │
│              ▼                                                   ▼                              │
│  ┌─────────────────────────────────────┐   ┌────────────────────────────────────────────────┐   │
│  │      KẾT XUẤT SỔ KẾ TOÁN & THUẾ     │   │         CỔNG THẨM ĐỊNH TÍN DỤNG NGÂN HÀNG      │   │
│  │ • Sổ Kế toán Mẫu S1a-HKD / S2a-HKD  │   │ • 1-Page Executive Underwriting Memo (Đèn màu) │   │
│  │ • Bóc tách doanh thu chịu thuế      │   │ • Báo cáo Stress-Test DSCR và Đệm tiền mặt     │   │
│  │ • Cảnh báo ngưỡng 1 tỷ (NĐ 141)     │   │ • Tra cứu chuỗi bằng chứng SHA-256 Audit Trail │   │
│  └─────────────────────────────────────┘   └────────────────────────────────────────────────┘   │
│                                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.2. 5 Cơ Chế Kiểm Soát & Xử Lý Nghiệp Vụ

#### 1. Nguyên lý Mỏ neo (The Anchor Principle) & Phân tầng Dữ liệu (Trust Tiering)
Để đảm bảo tính khách quan của dữ liệu đầu vào:
- **Tier 1A (Dữ liệu xác thực từ Ngân hàng):** Dữ liệu thu thập trực tiếp từ Open Banking API hoặc file sao kê có chữ ký số điện tử.
- **Tier 1B (Hóa đơn điện tử XML Tổng cục Thuế):** File XML hóa đơn có chữ ký số hợp lệ (`<SignatureValue>`) theo chuẩn Thông tư 78/2021/TT-BTC.
- **Tier 2 (Dữ liệu phần mềm bán hàng POS):** Dữ liệu xuất từ phần mềm POS (KiotViet, iPOS) đã qua đối soát khớp với dòng tiền ngân hàng.
- **Tier 3 (Dữ liệu tự khai báo):** Bảng tính Excel nội bộ, chứng từ viết tay.
*Nguyên tắc:* Dữ liệu tự khai báo (Tier 3) không thể tự nâng hạng nếu thiếu mỏ neo đối soát từ bên thứ ba.

#### 2. Thuật toán Đối soát Tam giác Tuyến tính $O(N)$ (2D Inverted Index Hashing)
Thay vì so sánh vét cạn lồng nhau $O(N \times M)$ gây nghẽn khi dữ liệu lớn, BelieveLedger ứng dụng phương pháp phân vùng không gian 2 chiều:
- **Phân vùng Thời gian (Time Bucketing):** Gom nhóm giao dịch theo cửa sổ 3–5 ngày để bù trừ độ trễ thanh toán.
- **Phân dải Số tiền theo Logarit (Log-Amount Binning):** Sử dụng hàm $\lfloor\log_{1.15}(\text{Số tiền})\rfloor$ để sai số $5\%$ luôn nằm gọn trong 9 ô hash lân cận.
- **Độ phức tạp:** Đạt mức tuyến tính $O(N)$, xử lý 1.000–5.000 giao dịch của một hộ kinh doanh trong **15 mili-giây**.

#### 3. Xử lý Gộp đơn Quyết toán Sàn TMĐT & POS (Many-to-One Batch Settlement)
Các sàn TMĐT (Shopee, Grab) và máy quẹt thẻ POS chuyển tiền gộp theo ngày sau khi đã trừ 8–15% phí sàn:
- Module `BatchSettlementAggregator` tự động gom các đơn lẻ theo `(ngày_quyết_toán, kênh_bán_hàng)`.
- Áp dụng công thức đối soát dòng tiền ròng: $\text{Tiền Ngân hàng Thực nhận} \approx \sum(\text{Doanh thu Đơn hàng}) \times (1 - \text{Phí sàn})$.

#### 4. Bóc tách Dòng tiền Phi doanh thu (Non-Revenue Inflow Filtering)
Hệ thống tự động nhận diện và phân loại các khoản tiền không phải là doanh thu bán hàng (chuyển khoản nội bộ giữa các tài khoản của chủ hộ, vay mượn người thân, hoàn trả tiền cọc) để tránh tính thuế sai lệch và không thổi phồng doanh thu khi thẩm định.

#### 5. Bản Tóm tắt Thẩm định Tín dụng 1 Trang (1-Page Executive Underwriting Memo)
Hỗ trợ cán bộ tín dụng sơ duyệt hồ sơ trong 3–5 phút thông qua:
- **Hệ thống Đèn giao thông 3 trạng thái:** 🟢 Duyệt (Dòng tiền thuần dương, Mỏ neo Tier 1 $\ge 70\%$, CCR $\ge 75\%$, DSCR $\ge 1.3x$) / 🟡 Thẩm tra bổ sung / 🔴 Từ chối.
- **Chỉ số Kỷ luật Tiền mặt (Cash Capture Ratio - CCR):** Đo lường tỷ lệ tiền mặt nộp vào ngân hàng so với doanh thu tiền mặt trên POS.
- **Mô phỏng Stress-Test:** Kiểm tra hệ số DSCR ở 3 kịch bản sụt giảm doanh thu (-10%, -25%, -40%).
- **Ngăn kéo Kiểm toán (Audit Drawer):** Đóng gói chuỗi mã băm SHA-256 để phục vụ hậu kiểm mà không làm rối mắt cán bộ sơ duyệt.

---

## 3. MÔ HÌNH KINH DOANH & LỘ TRÌNH TẠO DÒNG TIỀN (3-STAGE PAYER ROADMAP)

Để đảm bảo tính bền vững tài chính và không phụ thuộc vào chu kỳ đàm phán kéo dài của khối ngân hàng trong giai đoạn đầu:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                          LỘ TRÌNH 3 GIAI ĐOẠN TẠO DÒNG TIỀN (3-STAGE ROADMAP)                   │
├─────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                 │
│   GIAI ĐOẠN 1 (Tháng 1 - 6)       GIAI ĐOẠN 2 (Tháng 6 - 12)       GIAI ĐOẠN 3 (Năm 2 - 3)      │
│   B2B SaaS Đại Lý Thuế            B2C Pro Hộ Kinh Doanh            B2B Ngân Hàng / TCTD         │
│   ────────────────────            ─────────────────────            ────────────────────         │
│   • Thu phí quản lý hộ theo tháng • Bán gói phần mềm cho chủ hộ    • Phí xác minh Hộ chiếu      │
│   • 45k - 60k đ/HKD/tháng         • 79k - 99k đ/tháng/HKD          • 150k - 250k đ/hồ sơ thẩm   │
│   • Tăng 4x năng suất kế toán     • Tự động lập sổ S1a/S2a         • CHỈ ghi nhận khi ký Pilot  │
│                                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.1. Chi tiết Định giá & Khách hàng Trọng tâm
1. **Giai đoạn 1: B2B SaaS cho Đại lý Thuế & Kế toán Dịch vụ:**
   - Giá gói: 1.200.000 – 4.500.000 VNĐ/tháng cho đại lý quản lý từ 20 đến 100 hộ kinh doanh (tương đương 45.000 – 60.000 VNĐ/hộ/tháng).
   - Giá trị mang lại: Tăng năng suất của 1 nhân viên kế toán từ 25 hộ lên 100 hộ.
2. **Giai đoạn 2: B2C Pro cho Hộ Kinh Doanh Cá Thể:**
   - Gói Cơ bản: Miễn phí theo dõi dòng tiền đơn giản.
   - Gói Pro: **79.000 – 99.000 VNĐ/tháng** (hoặc 790.000 – 990.000 VNĐ/năm). Tự động kết xuất sổ S1a/S2a và theo dõi sức khỏe tài chính.
3. **Giai đoạn 3: B2B API Xác minh cho Ngân hàng & Tổ chức Tín dụng:**
   - Phí tra cứu dữ liệu xác thực: **150.000 – 250.000 VNĐ / lượt tra cứu** có sự đồng thuận của khách hàng.
   - Nguyên tắc kế toán: Chỉ ghi nhận doanh thu ngân hàng khi có thỏa thuận thử nghiệm chính thức (Pilot MoU).

---

## 4. PHƯƠNG PHÁP LUẬN ĐO LƯỜNG ĐỊNH LƯỢNG (CONTROLLED SIMULATION TRÊN 5 ARCHETYPES)

Khung đo lường thực nghiệm giả lập có kiểm soát (Controlled Simulation Protocol) nhằm ước tính thời gian xử lý hồ sơ trên 5 mô hình hộ kinh doanh điển hình:

| Mô hình Hộ Kinh Doanh | Doanh thu năm | Số lượng giao dịch | Thời gian lập sổ (Trước -> Sau) | Tiết kiệm chi phí/năm | TAT Thẩm định Ngân hàng (Trước -> Sau) |
|---|---|---|---|---|---|
| **1. Cà Phê Xanh (F&B)** | 1,92 tỷ VNĐ | ~750 GD/tháng | 35,0h -> 3,8h (-89,1%) | 26.208.000 VNĐ | 18 ngày -> 2 ngày |
| **2. Tạp Hóa Minh Phát (Bán lẻ)** | 2,80 tỷ VNĐ | ~1.800 GD/tháng | 42,0h -> 4,5h (-89,3%) | 31.500.000 VNĐ | 21 ngày -> 3 ngày |
| **3. Shop Mei Mei (E-Commerce)** | 1,45 tỷ VNĐ | ~450 GD/tháng | 28,0h -> 2,5h (-91,1%) | 21.420.000 VNĐ | 14 ngày -> 2 ngày |
| **4. Xưởng Mộc An Gia (Gia công)** | 3,60 tỷ VNĐ | ~120 GD/tháng | 32,0h -> 3,6h (-88,8%) | 23.856.000 VNĐ | 20 ngày -> 3 ngày |
| **5. Spa Quỳnh Anh (Dịch vụ)** | 950 triệu VNĐ | ~220 GD/tháng | 28,0h -> 3,1h (-88,9%) | 20.916.000 VNĐ | 15 ngày -> 2 ngày |
| **BÌNH QUÂN TOÀN HỆ THỐNG** | **2,14 TỶ VNĐ** | **~668 GD/tháng** | **33,0h -> 3,5h (-89,4%)** | **24.780.000 VNĐ** | **17,6 ngày -> 2,4 ngày (-86,4%)** |

*Ghi chú:* Kết quả trên là đo lường mô phỏng trong điều kiện chuẩn hóa; số liệu thực tế sẽ được kiểm chứng và cập nhật sau giai đoạn thử nghiệm Pilot.

---

## 5. DỰ PHÓNG TÀI CHÍNH & ĐƠN VỊ KINH TẾ (FINANCIAL PROJECTIONS 2026 – 2028)

Kịch bản tài chính cơ sở (Baseline Case) được xây dựng trên nguyên tắc thận trọng:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                             DỰ PHÓNG KẾT QUẢ KINH DOANH 3 NĂM (2026 - 2028)                     │
├──────────────────────────────────┬───────────────────┬─────────────────────┬────────────────────┤
│ Chỉ tiêu tài chính (ĐVT: VNĐ)    │ Năm 1 (2026)      │ Năm 2 (2027)        │ Năm 3 (2028)       │
├──────────────────────────────────┼───────────────────┼─────────────────────┼────────────────────┤
│ Số lượng Đại lý Thuế B2B         │ 35 đại lý         │ 120 đại lý          │ 350 đại lý         │
│ Số lượng HKD quản lý qua đại lý  │ 1.200 HKD         │ 6.500 HKD           │ 25.000 HKD         │
│ Số lượng HKD Pro trực tiếp (B2C) │ 300 HKD           │ 2.500 HKD           │ 12.000 HKD         │
│ Số lượt tra cứu Bank API         │ 0 (Giai đoạn MoU) │ 3.000 lượt          │ 20.000 lượt        │
├──────────────────────────────────┼───────────────────┼─────────────────────┼────────────────────┤
│ Doanh thu B2B SaaS Đại lý Thuế   │ 648.000.000       │ 3.510.000.000       │ 13.500.000.000     │
│ Doanh thu B2C HKD Pro            │ 237.000.000       │ 1.975.000.000       │ 9.480.000.000      │
│ Doanh thu Bank API               │ 0 (Chưa tính N1)  │ 600.000.000         │ 4.000.000.000      │
├──────────────────────────────────┼───────────────────┼─────────────────────┼────────────────────┤
│ TỔNG DOANH THU THUẦN             │ 885.000.000       │ 6.085.000.000       │ 26.980.000.000     │
│ Tổng Chi phí Hoạt động (OPEX)    │ 1.450.000.000     │ 4.800.000.000       │ 15.600.000.000     │
│ LỢI NHUẬN TRƯỚC THUẾ (EBITDA)    │ -565.000.000      │ +1.285.000.000      │ +11.380.000.000    │
│ TỶ SUẤT LỢI NHUẬN EBITDA         │ Âm (Đầu tư R&D)   │ 21,1%               │ 42,2%              │
│ TRẠNG THÁI TÀI CHÍNH             │ GIAI ĐOẠN ĐẦU TƯ  │ TIẾM CẬN HÒA VỐN    │ TĂNG TRƯỞNG QUY MÔ │
└──────────────────────────────────┴───────────────────┴─────────────────────┴────────────────────┘
```

> **Đối chiếu Kịch bản Tăng trưởng Tối ưu (Bull Case / Aggressive Adoption):**  
> Trường hợp tốc độ tiếp nhận thị trường bùng nổ do áp lực bắt buộc từ Nghị định 141/2026/NĐ-CP: Năm 1 đạt doanh thu **2,87 tỷ VNĐ** (EBITDA +770 triệu VNĐ, hòa vốn Tháng 8); Năm 2 đạt **17,60 tỷ VNĐ**; Năm 3 đạt **64,55 tỷ VNĐ** (EBITDA +42,05 tỷ VNĐ với 75.000 HKD). Đề án cam kết kỷ luật tài chính dựa trên **Kịch bản Cơ sở Thận trọng** nêu trên.

- **Chi phí thu hút khách hàng (CAC):** Ước tính **180.000 – 250.000 VNĐ / HKD** (kênh phân phối B2B2C qua Đại lý Thuế).
- **Doanh thu bình quân / khách hàng (ARPU):** **540.000 – 990.000 VNĐ / năm**.
- **Giá trị vòng đời khách hàng (LTV):** *Chưa đủ dữ liệu thực nghiệm để đo lường chính xác; kịch bản cơ sở chấp nhận lỗ trong năm đầu để tập trung mở rộng mạng lưới đại lý thuế và tệp người dùng.*

---

## 6. QUẢN TRỊ RỦI RO & KHUNG TUÂN THỦ PHÁP LÝ (COMPLIANCE & RISK GOVERNANCE)

Hệ thống tuân thủ đầy đủ các văn bản quy phạm pháp luật hiện hành:
1. **Nghị quyết 198/2025/QH15 & Nghị định 141/2026/NĐ-CP:** Lộ trình bãi bỏ thuế khoán từ 01/01/2026 và nâng ngưỡng không chịu thuế lên 1 tỷ đồng/năm.
2. **Thông tư 152/2025/TT-BTC & Thông tư 18/2026/TT-BTC:** Chế độ kế toán hộ kinh doanh và quy định hồ sơ, thủ tục quản lý thuế mới thay thế Thông tư 40/2021.
3. **Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15 & Nghị định 356/2025/NĐ-CP (Điều 8):** Quyền đồng thuận theo mục đích cụ thể (Purpose-Specific Consent), đánh giá tác động xử lý dữ liệu (DPIA) và quyền thu hồi quyền truy cập tức thì.
4. **Thông tư 64/2024/TT-NHNN:** Tiêu chuẩn kết nối Open Banking API; thời hạn chia sẻ dữ liệu tối đa 180 ngày và giới hạn đúng các trường dữ liệu được ủy quyền.
5. **Ranh giới Pháp lý về Chấm điểm Tín dụng:** BelieveLedger định vị là **Nền tảng Quản trị & Hỗ trợ Ra Quyết định (Decision Support Tool)**, không thay thế vai trò của Trung tâm Thông tin Tín dụng Quốc gia Việt Nam (CIC). Quyết định phê duyệt cấp tín dụng thuộc 100% về Ngân hàng đối tác.

---

## 7. DANH MỤC TÀI LIỆU THAM KHẢO (APA 7TH EDITION)

1. Government of Vietnam. (2026). *Nghị định số 141/2026/NĐ-CP sửa đổi, bổ sung một số điều của Nghị định số 68/2026/NĐ-CP quy định chi tiết thi hành Luật Thuế giá trị gia tăng và Luật Quản lý thuế đối với hộ kinh doanh*. Cổng Thông tin Điện tử Chính phủ.
2. Ministry of Finance Vietnam. (2025). *Thông tư số 152/2025/TT-BTC hướng dẫn chế độ kế toán cho hộ kinh doanh, cá nhân kinh doanh*. Bộ Tài chính Việt Nam.
3. State Bank of Vietnam. (2024). *Thông tư số 64/2024/TT-NHNN quy định về tiêu chuẩn kỹ thuật triển khai giao diện lập trình ứng dụng mở (Open API) trong ngành Ngân hàng*. Ngân hàng Nhà nước Việt Nam.
4. State Bank of Vietnam. (2025). *Nghị định số 94/2025/NĐ-CP quy định về Cơ chế thử nghiệm có kiểm soát trong lĩnh vực ngân hàng (Fintech Regulatory Sandbox)*. Chính phủ Việt Nam.
5. National Assembly of Vietnam. (2025). *Nghị quyết số 198/2025/QH15 về một số cơ chế, chính sách đặc thù tháo gỡ khó khăn, thúc đẩy phát triển kinh tế tư nhân*. Quốc hội Việt Nam.
6. World Bank Group. (2024). *Vietnam Development Report: Financial Inclusion and MSME Access to Finance*. World Bank Publications.
7. International Finance Corporation (IFC). (2023). *Closing the MSME Finance Gap in Emerging Markets: Vietnam Assessment Report*. World Bank Group.
8. FiinGroup JSC. (2024). *Vietnam Micro-SME Lending Market Report: Challenges in Uncollateralized Underwriting*. FiinResearch.
9. Kasikornbank & KiotViet. (2024). *Annual Partnership Review: Data-Driven MSME Lending in Vietnam*. KBank Innovation Lab.
10. MISA Joint Stock Company. (2025). *Annual Report on MISA Lending Platform Performance*. MISA Investor Relations.
11. Taylor, F. W. (1911). *The Principles of Scientific Management*. Harper & Brothers.
12. Barnes, R. M. (1980). *Motion and Time Study: Design and Measurement of Work* (7th ed.). John Wiley & Sons.
13. International Labour Organization (ILO). (1979). *Introduction to Work Study* (3rd ed.). International Labour Office Geneva.
14. Benford, F. (1938). The law of anomalous numbers. *Proceedings of the American Philosophical Society*, 78(4), 551–572.
15. Nigrini, M. J. (2012). *Benford's Law: Applications for Forensic Accounting, Auditing, and Fraud Detection*. John Wiley & Sons.


---

## 8. PHỤ LỤC: MA TRẬN 8 TÀI KHOẢN TRẢI NGHIỆM THỰC TẾ (LIVE DEMO MATRIX - 3 TABS)

Nhằm phục vụ công tác thẩm định trực tiếp của Ban Giám khảo, hệ thống BelieveLedger tích hợp sẵn tính năng **1-Click Demo Persona Switcher** tại Cổng Đăng nhập (`/login`) với 8 hồ sơ thuộc 3 nhóm chủ thể thể chế:

| Phân Hệ Tab | Tên Tài Khoản Persona | Vai Trò & Điểm Đặc Thù | Chỉ Số Dòng Tiền & Tín Dụng | Kịch Bản Kiểm Thử Trực Quan |
| :--- | :--- | :--- | :--- | :--- |
| **Tab 1: Hộ Kinh Doanh (3)** | **Cà Phê Xanh**<br>`demo-hkd@believeledger.vn`<br>Mật khẩu: `password123` | Quán cà phê F&B Quận 1, TP.HCM.<br>Mô phỏng hộ kinh doanh chịu áp lực tài chính. | **FHS: 30 / 100 (Hạng D)**<br>Dòng tiền âm: -738M VNĐ/kỳ<br>DSCR = 0.00x (Thâm hụt) | **Kiểm chứng Cảnh báo Sớm & Chốt An Toàn:**<br>Hệ thống tự động cắm cờ cảnh báo rủi ro thanh khoản, tạm dừng gợi ý khoản vay (hạn mức đề xuất 0đ) để bảo vệ hộ kinh doanh. |
| | **Nông Sản Tây Nguyên**<br>`demo-hkd2@believeledger.vn`<br>Mật khẩu: `password123` | Cơ sở sản xuất & bán buôn nông sản.<br>Doanh thu ổn định trong hạn mức miễn thuế. | **FHS: 68 / 100 (Hạng B)**<br>Dòng tiền thặng dư dương<br>Mẫu sổ: **S1a-HKD** (<= 1 tỷ) | **Kiểm chứng Vay Vốn & Sổ Miễn Thuế:**<br>Gợi ý gói vay tín chấp an toàn 50–100 triệu với mức trả góp FCFDS < 30% dòng tiền thặng dư; xuất sổ S1a-HKD chuẩn. |
| | **Thời Trang Hà Thành**<br>`demo-hkd3@believeledger.vn`<br>Mật khẩu: `password123` | Cơ sở may mặc & thời trang bán lẻ.<br>Doanh thu quy mô lớn vượt 1 tỷ đồng/năm. | **FHS: 88 / 100 (Hạng A)**<br>Doanh thu > 1 tỷ đồng/năm<br>Mẫu sổ: **S2a-HKD** (Phần trăm) | **Kiểm chứng Kê Khai Thuế Doanh Thu Lớn:**<br>Kích hoạt Mẫu S2a-HKD phân bổ thuế 4 nhóm ngành theo Thông tư 40/2021/TT-BTC và Nghị định 141/2026/NĐ-CP. |
| **Tab 2: Ngân Hàng (3)** | **Vietcombank SME**<br>`demo-vcb@believeledger.vn`<br>Mật khẩu: `password123` | Chuyên viên quan hệ khách hàng SME/HKD.<br>Tiếp nhận và sơ duyệt hồ sơ vay tín chấp. | Quyền xem: Executive Underwriting Memo, Trust Tiering, Radar Chart | **Kiểm chứng Sơ Duyệt Tín Dụng 3 Phút:**<br>Hệ thống Đèn Giao Thông (Xanh/Vàng/Đỏ) theo chuẩn Basel III; xem khuyến nghị hạn mức an toàn trong 3 phút. |
| | **BIDV SME Banking**<br>`demo-bidv@believeledger.vn`<br>Mật khẩu: `password123` | Cán bộ thẩm định rủi ro tín dụng.<br>Đánh giá kịch bản stress-test chuyên sâu. | Quyền xem: Báo cáo Stress-Test 3 kịch bản, Cash Buffer Months, DSCR | **Kiểm chứng Thẩm Định Chuyên Sâu Basel III:**<br>Kiểm tra ma trận độ nhạy khi doanh thu giảm 25% hoặc 40%; bóc tách nguồn mỏ neo Tier 1A/1B. |
| | **VietinBank SME**<br>`demo-vietin@believeledger.vn`<br>Mật khẩu: `password123` | Giám đốc khối quản trị rủi ro.<br>Hậu kiểm và đối soát tính toàn vẹn dữ liệu. | Quyền xem: Drawer Audit Trail 5 lớp, Chuỗi băm SHA-256 Merkle Tree | **Kiểm chứng Tính Toàn Vẹn Mật Mã Học:**<br>Tra cứu chuỗi mã băm SHA-256 cho từng chỉ báo tài chính, tải file JSON kiểm toán không thể chối bỏ. |
| **Tab 3: Quản Lý & Thuế (2)** | **Chi Cục Thuế**<br>`demo-tax@believeledger.vn`<br>Mật khẩu: `password123` | Cán bộ kiểm tra thuế hộ kinh doanh.<br>Tiếp nhận dữ liệu kê khai thuế điện tử. | Quyền xem: Sổ S1a-HKD, Sổ S2a-HKD, Giám sát ngưỡng 1 tỷ NĐ 141 | **Kiểm chứng Giám Sát Tuân Thủ Thuế:**<br>Xem dữ liệu doanh thu bóc tách theo 4 nhóm ngành; tuyệt đối không tiếp cận thông tin tín dụng ngân hàng (Least Privilege). |
| | **BelieveLedger Admin**<br>`demo-admin@believeledger.vn`<br>Mật khẩu: `password123` | Đội ngũ vận hành kỹ thuật BelieveLedger.<br>Giám sát an ninh và phân quyền hệ thống. | Toàn quyền cấu hình hệ thống, quản trị Consent Hub, giám sát Audit Logs | **Kiểm chứng Quản Trị Hệ Thống:**<br>Quản lý vòng đời tài khoản, giám sát trạng thái kết nối Open Banking API và lịch sử thu hồi quyền tức thì. |
