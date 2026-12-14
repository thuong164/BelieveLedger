# BỘ SLIDE THUYẾT TRÌNH CHUNG KẾT ATTACKER 2026 (10 SLIDES)
## BELIEVELEDGER — NỀN TẢNG QUẢN TRỊ DỮ LIỆU DÒNG TIỀN & XÁC THỰC TÍN DỤNG CHO HỘ KINH DOANH

- **Mã tài liệu**: `SLIDE-DECK-10SLIDES-V2`
- **Phiên bản**: `2.0.0`
- **Tương thích kịch bản**: `docs/proposals/PITCH_DECK_SCRIPT_6MIN.md`
- **Định dạng hiển thị**: 16:9 Giao diện Dark-Mode chuyên nghiệp

---

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 MỤC LỤC 10 SLIDES PITCH DECK CHUNG KẾT                          │
├───────┬───────────────────────────────────────────────────────────┬─────────────────────────────┤
│ Slide │ Chủ đề chính                                              │ Điểm nhấn hình ảnh / Visual │
├───────┼───────────────────────────────────────────────────────────┼─────────────────────────────┤
│ 01    │ Mở đầu: Cuốn sổ giấy & Vấn đề 5,5 triệu Hộ kinh doanh     │ Tương phản Sổ giấy vs App   │
│ 02    │ Bối cảnh 2026: Chuyển đổi thuế khoán & Nhu cầu vốn        │ Infographic NĐ 141 & IFC    │
│ 03    │ Giải pháp BelieveLedger: Nền tảng đối soát dữ liệu 3 bên  │ Sơ đồ luồng dữ liệu 3 bên   │
│ 04    │ Lõi công nghệ: Thuật toán đối soát O(N) & Mỏ neo dữ liệu  │ Ma trận phân tầng dữ liệu   │
│ 05    │ Trải nghiệm Cán bộ tín dụng: 1-Page Underwriting Memo     │ UI Tóm tắt thẩm định 3 phút │
│ 06    │ Bằng chứng thực nghiệm: Nghiên cứu Time-Motion Study      │ Biểu đồ giảm 89% thời gian  │
│ 07    │ Mô hình doanh thu: Lộ trình 3 giai đoạn tạo dòng tiền     │ Lộ trình Payer Roadmap      │
│ 08    │ Đơn vị kinh tế & Dự phóng tài chính 3 năm                 │ Kịch bản tài chính thận trọng   │
│ 09    │ Khác biệt cạnh tranh & Khung tuân thủ pháp lý             │ Bảng đối chiếu & Consent        │
│ 10    │ Đội ngũ thực thi & Kế hoạch hành động                     │ Chân dung Founder & Kế hoạch│
└───────┴───────────────────────────────────────────────────────────┴─────────────────────────────┘
```

---

### SLIDE 01: VẤN ĐỀ CỦA 5,5 TRIỆU HỘ KINH DOANH
- **Tiêu đề chính**: **5,5 TRIỆU HỘ KINH DOANH & KHOẢNG TRỐNG DỮ LIỆU TÍN DỤNG**
- **Tiêu đề phụ**: *Khi dòng tiền buôn bán hàng ngày chưa được chuẩn hóa để tiếp cận vốn ngân hàng.*
- **Bố cục & Hình ảnh**:
  - Hình ảnh so sánh thực tế:
    - *Bên trái (Thực trạng)*: Cuốn sổ tay ghi chép thủ công, sao kê in giấy rời rạc.
    - *Bên phải (Giải pháp)*: Giao diện BelieveLedger chuẩn hóa dòng tiền với chỉ số tin cậy và báo cáo phân tích trực quan.
- **Nội dung chính**:
  - **70%** Hộ kinh doanh không có tài sản đảm bảo là bất động sản đáp ứng tiêu chuẩn thế chấp (Nguồn: World Bank).
  - **90,7%** Hộ kinh doanh chưa tiếp cận được nguồn vốn tín dụng ngân hàng chính thức (Nguồn: FiinGroup).
  - *Vấn đề cốt lõi: Hộ kinh doanh có dòng tiền thực tế, nhưng dữ liệu phân mảnh và thiếu công cụ đối soát độc lập.*

---

### SLIDE 02: BỐI CẢNH PHÁP LÝ & CƠ HỘI THỊ TRƯỜNG NĂM 2026
- **Tiêu đề chính**: **BƯỚC NGOẶT CHÍNH SÁCH 2026 & NHU CẦU THỊ TRƯỜNG**
- **Tiêu đề phụ**: *Khi việc chuyển đổi sang kê khai thuế tạo động lực số hóa dữ liệu kế toán.*
- **Bố cục & Hình ảnh**:
  - 2 khối thông tin thể hiện yếu tố thúc đẩy thị trường:
    - *Yếu tố Chính sách*: **Nghị quyết 198/2025/QH15** bãi bỏ thuế khoán; **Nghị định 141/2026/NĐ-CP** (ngưỡng 1 tỷ) và **Thông tư 152/2025/TT-BTC** bắt buộc hộ kinh doanh lập sổ kế toán điện tử Mẫu S1a (doanh thu $\le 1$ tỷ) và Mẫu S2a (doanh thu $> 1$ tỷ).
    - *Nhu cầu Vốn*: Khoảng trống tài chính của khối doanh nghiệp siêu nhỏ và hộ kinh doanh tại Việt Nam ước tính **21,7 Tỷ USD** (Nguồn: IFC).
- **Nội dung chính**:
  - Áp lực tuân thủ quy định kế toán mới thúc đẩy các hộ kinh doanh và đại lý thuế tìm kiếm công cụ tự động hóa.
  - Việc chuẩn hóa dữ liệu dòng tiền phục vụ thuế đồng thời tạo ra nguồn dữ liệu đầu vào cho quy trình thẩm định tín dụng.

---

### SLIDE 03: GIẢI PHÁP BELIEVELEDGER
- **Tiêu đề chính**: **BELIEVELEDGER: NỀN TẢNG ĐỐI SOÁT DỮ LIỆU ĐA NGUỒN**
- **Tiêu đề phụ**: *Tổng hợp dữ liệu giao dịch hàng ngày để tự động lập sổ kế toán và tạo báo cáo thẩm định dòng tiền.*
- **Bố cục & Hình ảnh**:
  - Sơ đồ tương tác giữa 3 chủ thể:
    - **Trung tâm**: Nền tảng BelieveLedger (Chuẩn hóa dữ liệu, Đối soát 3 bên, Lưu vết mã băm SHA-256).
    - **Nguồn đầu vào**: Dữ liệu Sao kê Ngân hàng / Open API, Hóa đơn điện tử XML CQT, Dữ liệu POS và sàn TMĐT.
    - **Đầu ra 1 (Phía Thuế)**: Sổ kế toán Mẫu S1a/S2a điện tử, Báo cáo thuế ẩn danh.
    - **Đầu ra 2 (Phía Ngân hàng)**: Báo cáo Thẩm định 1 Trang (Executive Underwriting Memo), Kiểm tra Stress-Test dòng tiền.
- **Nội dung chính**:
  - Một nền tảng giải quyết đồng thời nhu cầu tuân thủ chế độ kế toán và nhu cầu chứng minh năng lực tài chính phục vụ vay vốn.

---

### SLIDE 04: LÕI CÔNG NGHỆ & NGUYÊN LÝ MỎ NEO
- **Tiêu đề chính**: **LÕI CÔNG NGHỆ: THUẬT TOÁN ĐỐI SOÁT O(N) & PHÂN TẦNG DỮ LIỆU**
- **Tiêu đề phụ**: *Bảo đảm tính khách quan bằng các mỏ neo độc lập từ bên thứ ba.*
- **Bố cục & Hình ảnh**:
  - Bảng phân tầng độ tin cậy dữ liệu (Data Trust Tiering):
    - **Tier 1A**: Dữ liệu từ Open Banking API có xác thực ủy quyền của chủ tài khoản.
    - **Tier 1B**: Hóa đơn điện tử XML có chữ ký số hợp lệ của Tổng cục Thuế.
    - **Tier 2**: Dữ liệu xuất từ phần mềm POS (KiotViet, iPOS) đã khớp đối soát ngân hàng.
    - **Tier 3**: Bảng tính Excel tự lập — *Không bao giờ tự nâng tier nếu thiếu mỏ neo đối soát*.
  - Khung thuật toán: **2D Inverted Index Hashing $O(N)$**, **Kiểm tra Benford's Law (MAD)**, **Lưu vết chuỗi băm SHA-256**.
- **Nội dung chính**:
  - Tự động phát hiện các trường hợp chỉnh sửa file hoặc doanh thu bất thường; xử lý đối soát trong 15 mili-giây trên quy mô hộ kinh doanh.

---

### SLIDE 05: TRẢI NGHIỆM CÁN BỘ TÍN DỤNG: 1-PAGE UNDERWRITING MEMO
- **Tiêu đề chính**: **CỔNG THẨM ĐỊNH NGÂN HÀNG: BẢN TÓM TẮT 1 TRANG (MEMO)**
- **Tiêu đề phụ**: *Hỗ trợ cán bộ tín dụng sơ duyệt hồ sơ trong 3–5 phút với hệ thống Đèn giao thông.*
- **Bố cục & Hình ảnh**:
  - Giao diện thực tế của Cổng Ngân hàng (Bank Underwriter Portal):
    - **Đèn giao thông 3 trạng thái**: 🟢 Khuyến nghị Duyệt / 🟡 Cần thẩm tra thêm / 🔴 Từ chối.
    - **3 Nhóm chỉ số trọng yếu**: Doanh thu thực nhận qua ngân hàng, Tỷ lệ mỏ neo Tier 1, Hệ số DSCR chuẩn Basel III (🟢 Safe $\ge 1.50x$, 🟡 Watch $1.00x \le \text{DSCR} < 1.50x$, 🔴 Distress $< 1.00x$).
    - **Nhận diện 3 rủi ro chính**: Mùa vụ, tỷ lệ tiền mặt và rủi ro tuân thủ thuế kèm biện pháp kiểm soát.
    - **Ngăn kéo kiểm toán (Audit Drawer)**: Tra cứu mã băm SHA-256 phục vụ hậu kiểm.
- **Nội dung chính**:
  - Cung cấp bức tranh tài chính rõ ràng, có căn cứ định lượng giúp rút ngắn thời gian xử lý hồ sơ.

---

### SLIDE 06: BẰNG CHỨNG THỰC NGHIỆM: TIME-MOTION STUDY
- **Tiêu đề chính**: **BẰNG CHỨNG ĐỊNH LƯỢNG: KẾT QUẢ TIME-MOTION STUDY**
- **Tiêu đề phụ**: *Khung đo lường giả lập có kiểm soát trên 5 mô hình hộ kinh doanh điển hình.*
- **Bố cục & Hình ảnh**:
  - Biểu đồ so sánh thời gian trước và sau khi sử dụng:
    - *Đối với Hộ kinh doanh & Đại lý thuế*: Thời gian lập sổ kế toán giảm từ **33,0 giờ xuống 3,5 giờ / tháng** (**Giảm 89,4%**). Tiết kiệm chi phí tương đương **24,8 triệu VNĐ/năm**. Năng suất kế toán viên tăng **4 lần** (quản lý từ 25 lên 100 hộ).
    - *Đối với Ngân hàng*: Thời gian công thẩm định giảm từ **40 giờ xuống 5,2 giờ / hồ sơ** (**Giảm 87,0%**). Thời gian phê duyệt rút ngắn từ **14–21 ngày xuống 2–3 ngày**.
- **Nội dung chính**:
  - Số liệu thực chứng chứng minh giá trị kinh tế cụ thể cho cả hộ kinh doanh, đại lý thuế và ngân hàng.

---

### SLIDE 07: LỘ TRÌNH 3 GIAI ĐOẠN TẠO DÒNG TIỀN
- **Tiêu đề chính**: **MÔ HÌNH DOANH THU THỰC TẾ: LỘ TRÌNH 3 GIAI ĐOẠN**
- **Tiêu đề phụ**: *Tự chủ dòng tiền từ Đại lý Thuế và Hộ kinh doanh trước khi thu phí dịch vụ từ Ngân hàng.*
- **Bố cục & Hình ảnh**:
  - Sơ đồ lộ trình 3 bước:
    - **Giai đoạn 1 (Tháng 1–6)**: B2B SaaS cho Đại lý Thuế (45k–60k đ/HKD/tháng). *Tạo dòng tiền ngay, CAC thấp*.
    - **Giai đoạn 2 (Tháng 6–12)**: B2C Pro cho Hộ kinh doanh (79k–99k đ/tháng). *Tự động lập sổ S1a/S2a, quản lý dòng tiền*.
    - **Giai đoạn 3 (Năm 2–3)**: B2B API Ngân hàng (150k–250k đ/lượt xác minh). *Chỉ ghi nhận khi có thỏa thuận thử nghiệm chính thức*.
- **Nội dung chính**:
  - Mô hình kinh doanh thực tế, không phụ thuộc vào dòng tiền ngân hàng trong năm đầu tiên.

---

### SLIDE 08: ĐƠN VỊ KINH TẾ & DỰ PHÓNG TÀI CHÍNH 3 NĂM
- **Tiêu đề chính**: **HIỆU QUẢ KINH TẾ ĐƠN VỊ & DỰ PHÓNG TÀI CHÍNH**
- **Tiêu đề phụ**: *Kịch bản cơ sở thận trọng: Chấp nhận đầu tư mở rộng trong năm đầu.*
- **Bố cục & Hình ảnh**:
  - Bảng dự phóng tài chính 3 năm (Kịch bản Cơ sở Thận trọng):
    - **Năm 1 (2026)**: Doanh thu **885 Triệu VNĐ** | OPEX 1,45 Tỷ | EBITDA **-565 Triệu VNĐ** (Giai đoạn đầu tư R&D).
    - **Năm 2 (2027)**: Doanh thu **6,08 Tỷ VNĐ** | OPEX 4,80 Tỷ | EBITDA **+1,28 Tỷ VNĐ** (Đạt điểm hòa vốn).
    - **Năm 3 (2028)**: Doanh thu **26,98 Tỷ VNĐ** | OPEX 15,60 Tỷ | EBITDA **+11,38 Tỷ VNĐ** (Tăng trưởng quy mô).
    - *(Kịch bản Tối ưu Bull Case: Năm 1 đạt 2,87 Tỷ - Hòa vốn Tháng 8; Năm 2 đạt 17,60 Tỷ; Năm 3 đạt 64,55 Tỷ)*.
  - Chỉ số kinh tế đơn vị: **CAC: 180.000 – 250.000 VNĐ** | **ARPU: 540.000 – 990.000 VNĐ/năm**.
- **Nội dung chính**:
  - Mô hình tài chính kỷ luật, không thổi phồng hòa vốn sớm, tập trung vào tăng trưởng bền vững.

---

### SLIDE 09: KHÁC BIỆT CẠNH TRANH & KHUNG TUÂN THỦ PHÁP LÝ
- **Tiêu đề chính**: **KHÁC BIỆT CẠNH TRANH & TUÂN THỦ PHÁP LÝ**
- **Tiêu đề phụ**: *Vị thế nền tảng trung lập đa nguồn và tuân thủ chuẩn bảo vệ dữ liệu cá nhân.*
- **Bố cục & Hình ảnh**:
  - Bảng so sánh và khung tuân thủ:
    - *Khác biệt với phần mềm bán hàng đơn lẻ*: BelieveLedger là nền tảng trung lập, tổng hợp dữ liệu từ nhiều tài khoản ngân hàng, POS và sàn TMĐT khác nhau.
    - *Bảo vệ Dữ liệu Cá nhân*: Tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (Điều 8) (Quyền ủy quyền có thời hạn $\le 180$ ngày, thu hồi tức thì, ẩn danh $k \ge 5$).
    - *Ranh giới Pháp lý rõ ràng*: BelieveLedger định vị là Decision Support Tool, không thay thế vai trò của CIC và quyền quyết định cấp tín dụng của ngân hàng.
- **Nội dung chính**:
  - Giải pháp bảo đảm tính pháp lý và an toàn dữ liệu, tạo niềm tin cho người dùng và đối tác.

---

### SLIDE 10: ĐỘI NGŨ THỰC THI & KẾ HOẠCH HÀNH ĐỘNG
- **Tiêu đề chính**: **ĐỘI NGŨ THỰC THI & KẾ HOẠCH TRIỂN KHAI**
- **Tiêu đề phụ**: *Kết hợp chuyên môn về kỹ thuật hệ thống, khoa học dữ liệu, rủi ro tín dụng và chính sách thuế.*
- **Bố cục & Hình ảnh**:
  - 4 trụ cột chuyên môn của đội ngũ:
    - **Trưởng nhóm Công nghệ**: Kỹ thuật hệ thống phân tán, Open API và an toàn thông tin.
    - **Chuyên gia Dữ liệu**: Mô hình thống kê định lượng và thuật toán phát hiện bất thường.
    - **Chuyên gia Rủi ro Tín dụng**: Kinh nghiệm quản trị rủi ro và thẩm định tín dụng phân khúc SME/Cá nhân.
    - **Cố vấn Kế toán & Thuế**: Am hiểu quy định Thông tư 152 và chế độ kế toán hộ kinh doanh.
- **Nội dung chính**:
  - Kế hoạch triển khai rõ ràng, sẵn sàng đồng hành cùng hộ kinh doanh và các đối tác tài chính trong lộ trình chuyển đổi số.


---

### SLIDE 10B (PHỤ LỤC): MA TRẬN 8 TÀI KHOẢN TRẢI NGHIỆM THỰC TẾ (LIVE DEMO)
- **Tiêu đề chính**: **TRẢI NGHIỆM TRỰC TIẾP HỆ THỐNG: 8 DEMO PERSONAS PHÂN THEO 3 PHÂN HỆ**
- **Tiêu đề phụ**: *Tính năng 1-Click Demo Persona Switcher tại Cổng Đăng nhập (`/login`) phục vụ Ban Giám khảo.*
- **Bố cục & Hình ảnh**:
  - **Tab 1: Hộ Kinh Doanh (3 hồ sơ - Mật khẩu chung: `password123`)**:
    - *Cà Phê Xanh* (`demo-hkd@believeledger.vn`): FHS 30 (Hạng D) — Dòng tiền âm -738M, kích hoạt Chốt an toàn (hạn mức 0đ).
    - *Nông Sản Tây Nguyên* (`demo-hkd2@believeledger.vn`): FHS 68 (Hạng B) — Doanh thu <= 1 tỷ, Mẫu S1a-HKD, hạn mức 50–100 triệu.
    - *Thời Trang Hà Thành* (`demo-hkd3@believeledger.vn`): FHS 88 (Hạng A) — Doanh thu > 1 tỷ, Mẫu S2a-HKD tính thuế theo % doanh thu.
  - **Tab 2: Ngân Hàng (3 cán bộ - Mật khẩu: `password123`)**:
    - *Vietcombank SME* (`demo-vcb@believeledger.vn`): Sơ duyệt tín chấp 3 phút với Đèn giao thông Basel III.
    - *BIDV SME Banking* (`demo-bidv@believeledger.vn`): Thẩm định rủi ro kịch bản sốc -25%, -40%, Cash Buffer.
    - *VietinBank SME* (`demo-vietin@believeledger.vn`): Hậu kiểm mật mã chuỗi băm SHA-256 Merkle Tree RFC 6962.
  - **Tab 3: Quản Lý & Thuế (2 đơn vị - Mật khẩu: `password123`)**:
    - *Chi Cục Thuế* (`demo-tax@believeledger.vn`): Giám sát sổ S1a/S2a và ngưỡng 1 tỷ NĐ 141/2026.
    - *BelieveLedger Admin* (`demo-admin@believeledger.vn`): Quản trị Consent Hub và Audit Trail theo Luật 91/2025/QH15.
