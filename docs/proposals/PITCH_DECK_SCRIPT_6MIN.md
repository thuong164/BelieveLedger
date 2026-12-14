# KỊCH BẢN THUYẾT TRÌNH PITCH DECK CHUNG KẾT ATTACKER 2026 (6 PHÚT / 360 GIÂY)
## DỰ ÁN: BELIEVELEDGER — NỀN TẢNG QUẢN TRỊ DỮ LIỆU DÒNG TIỀN CHO HỘ KINH DOANH

- **Mã tài liệu**: `PITCH-SCRIPT-6MIN-V2`
- **Phiên bản**: `2.0.0`
- **Thời lượng quy định**: 6 phút (360 giây) thuyết trình + 6 phút Q&A phản biện Ban Giám khảo
- **Người trình bày**: Đại diện Đội ngũ Sáng lập BelieveLedger
- **Đạo cụ sân khấu**:
  1. Tay trái: **Một cuốn sổ cái ghi tay bằng giấy bìa nâu cũ kỹ, quăn góc, dính vệt cà phê**.
  2. Tay phải: **Chiếc điện thoại thông minh mở giao diện BelieveLedger Credit Passport**.

---

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                           TỔNG HỢP TIẾN TRÌNH PITCHING 10 SLIDE (6 PHÚT)                        │
├───────┬───────────────────────────────────────────────────────────┬──────────────┬──────────────┤
│ Slide │ Tiêu đề / Nội dung cốt lõi                                │ Thời lượng   │ Mốc thời gian│
├───────┼───────────────────────────────────────────────────────────┼──────────────┼──────────────┤
│ 1     │ Mở đầu: Cuốn sổ giấy & Vấn đề 5,5 triệu Hộ kinh doanh     │ 35 giây      │ 0:00 - 0:35  │
│ 2     │ Bước ngoặt thể chế 2026: Chuyển đổi thuế khoán & Vốn      │ 35 giây      │ 0:35 - 1:10  │
│ 3     │ Giải pháp BelieveLedger: Cầu nối dữ liệu minh bạch        │ 35 giây      │ 1:10 - 1:45  │
│ 4     │ Trọng tâm công nghệ: Đối soát O(N) & Mỏ neo dữ liệu       │ 40 giây      │ 1:45 - 2:25  │
│ 5     │ Trải nghiệm Cán bộ tín dụng: 1-Page Underwriting Memo     │ 40 giây      │ 2:25 - 3:05  │
│ 6     │ Bằng chứng thực nghiệm: Tiết kiệm 89% thời gian làm sổ    │ 40 giây      │ 3:05 - 3:45  │
│ 7     │ Mô hình doanh thu 3 giai đoạn: Đi từ Đại lý Thuế đến Bank │ 35 giây      │ 3:45 - 4:20  │
│ 8     │ Đơn vị kinh tế, Unit Economics & Dự phóng 3 năm           │ 35 giây      │ 4:20 - 4:55  │
│ 9     │ Khác biệt cạnh tranh, Bảo mật dữ liệu & Tuân thủ pháp lý  │ 35 giây      │ 4:55 - 5:30  │
│ 10    │ Đội ngũ thực thi & Kế hoạch triển khai                    │ 30 giây      │ 5:30 - 6:00  │
└───────┴───────────────────────────────────────────────────────────┴──────────────┴──────────────┘
```

---

### SLIDE 1: VẤN ĐỀ CỦA 5,5 TRIỆU HỘ KINH DOANH (0:00 – 0:35 | 35 Giây)
- **Hình ảnh Slide**: Hình ảnh tương phản giữa cuốn sổ giấy nhăn nheo lem luốc bên ly cà phê và giao diện ứng dụng BelieveLedger. Tiêu đề: *"5,5 Triệu Hộ Kinh Doanh & Khoảng Trống Dữ Liệu Tín Dụng."*
- **Hành động Sân khấu**: Diễn giả bước ra giữa sân khấu, **giơ cuốn sổ cái giấy bìa nâu** về phía Ban Giám khảo. Giọng nói rõ ràng, chân thành.
- **Lời thoại Diễn giả**:
  > *"Kính thưa Hội đồng Giám khảo, trên tay tôi là cuốn sổ ghi chép hàng ngày của chị Lan — chủ một quán cà phê tại TP.HCM. Suốt 8 năm qua, toàn bộ dòng tiền thu chi và uy tín kinh doanh của chị đều nằm trong những trang giấy viết tay này.
  >
  > Nhưng khi chị Lan đến ngân hàng xin vay 150 triệu đồng để nâng cấp máy móc, cuốn sổ này không thể dùng làm căn cứ thẩm định. Ngân hàng không thể giải ngân vì chị không có tài sản thế chấp và thiếu báo cáo tài chính chuẩn mực.
  >
  > Chị Lan là một trong số hơn **70% hộ kinh doanh tại Việt Nam** gặp khó khăn tương tự: Có dòng tiền kinh doanh thực tế, nhưng dữ liệu phân mảnh và chưa thể kiểm chứng độc lập."*

---

### SLIDE 2: BƯỚC NGOẶT CHÍNH SÁCH NĂM 2026 (0:35 – 1:10 | 35 Giây)
- **Hình ảnh Slide**: Infographic thể hiện cột mốc 2026 với Nghị định 141/2026/NĐ-CP, Thông tư 152/2025/TT-BTC bắt buộc ghi sổ S1a/S2a, và khoảng trống tài chính 21,7 tỷ USD theo báo cáo của IFC.
- **Lời thoại Diễn giả**:
  > *"Năm 2026 mở ra một bước ngoặt lớn về chính sách:
  >
  > **Nghị định 141** và **Thông tư 152** chính thức bãi bỏ chế độ Thuế khoán, yêu cầu các hộ kinh doanh phải chuyển sang kê khai doanh thu thực tế và lập Sổ kế toán điện tử Mẫu S1a hoặc S2a.
  >
  > Cùng lúc đó, theo Tổ chức Tài chính Quốc tế (IFC), khoảng trống tín dụng của khối doanh nghiệp siêu nhỏ và hộ kinh doanh tại Việt Nam lên tới **21,7 tỷ USD**. Khi các hộ kinh doanh bắt buộc phải số hóa dữ liệu để tuân thủ thuế, đây chính là cơ hội để chuẩn hóa dữ liệu dòng tiền phục vụ thẩm định tín dụng."*

---

### SLIDE 3: GIẢI PHÁP BELIEVELEDGER (1:10 – 1:45 | 35 Giây)
- **Hình ảnh Slide**: Sơ đồ luồng dữ liệu 3 bên: Hộ kinh doanh kết nối với Cơ quan Thuế (S1a/S2a) và Ngân hàng (Báo cáo Thẩm định Dòng tiền).
- **Lời thoại Diễn giả**:
  > *"BelieveLedger được phát triển để giải quyết đồng thời hai nhu cầu này:
  >
  > Hệ thống tự động tổng hợp dữ liệu từ tài khoản ngân hàng, mã VietQR, hóa đơn điện tử XML và phần mềm POS.
  >
  > - **Về phía Thuế:** Tự động kết xuất Sổ kế toán Mẫu S1a/S2a đúng chuẩn Thông tư 152, giúp hộ kinh doanh tuân thủ quy định và tránh rủi ro xử phạt.
  > - **Về phía Ngân hàng:** Đóng gói dữ liệu thành báo cáo thẩm định dòng tiền minh bạch, có thể kiểm chứng toán học để phục vụ quy trình xét duyệt khoản vay."*

---

### SLIDE 4: LÕI CÔNG NGHỆ & MỎ NEO DỮ LIỆU (1:45 – 2:25 | 40 Giây)
- **Hình ảnh Slide**: Sơ đồ thuật toán đối soát 3 bên (Bank vs POS vs Tax XML) với bảng phân tầng dữ liệu Tier 1A (Open API), Tier 1B (XML Thuế), Tier 2 (POS), Tier 3 (Tự khai) và chuỗi mã băm SHA-256.
- **Lời thoại Diễn giả**:
  > *"Làm sao ngân hàng có thể tin vào dữ liệu do hộ kinh doanh cung cấp?
  >
  > Hệ thống vận hành theo **Nguyên lý Mỏ neo (Anchor Principle)**: Dữ liệu tự khai (file CSV, sổ tay) mặc định ở Tier 3 và không thể tự nâng hạng nếu thiếu mỏ neo đối soát từ bên thứ ba (Open Banking API hoặc Hóa đơn điện tử XML có chữ ký số của Tổng cục Thuế).
  >
  > Chúng tôi ứng dụng thuật toán **2D Inverted Index Hashing đạt độ phức tạp tuyến tính O(N)**, cho phép đối soát 1.000–5.000 giao dịch của một hộ kinh doanh chỉ trong **15 mili-giây**. Các trường hợp sửa file hoặc doanh thu bất thường sẽ bị phát hiện tự động qua kiểm định Benford và phân tích tính nhất quán đa tháng."*

---

### SLIDE 5: TRẢI NGHIỆM CÁN BỘ TÍN DỤNG: 1-PAGE MEMO (2:25 – 3:05 | 40 Giây)
- **Hình ảnh Slide**: Giao diện Cổng Ngân hàng hiển thị **1-Page Executive Underwriting Memo** với hệ thống Đèn giao thông (🟢/🟡/🔴), 3 chỉ số trọng yếu, mô phỏng Stress-test DSCR và ngăn kéo Audit Drawer.
- **Lời thoại Diễn giả**:
  > *"Đối với Cán bộ tín dụng, họ không có thời gian xem hàng trăm mã băm. Vì vậy, chúng tôi thiết kế **Bản Tóm tắt Thẩm định 1 Trang (Executive Underwriting Memo)** phục vụ sơ duyệt trong 3 phút:
  >
  > - **Hệ thống Đèn giao thông rõ ràng:** 🟢 Xanh (Đủ điều kiện duyệt hạn mức) / 🟡 Vàng (Cần thẩm tra bổ sung) / 🔴 Đỏ (Cảnh báo rủi ro).
  > - **3 Nhóm chỉ số định lượng:** Doanh thu thực nhận qua ngân hàng, Tỷ lệ mỏ neo Tier 1, và Hệ số trả nợ DSCR khi doanh thu sụt giảm 25%.
  > - Toàn bộ chuỗi mã băm SHA-256 được lưu trữ trong ngăn kéo kiểm toán, sẵn sàng trích xuất khi phục vụ công tác hậu kiểm."*

---

### SLIDE 6: BẰNG CHỨNG THỰC NGHIỆM: TIME-MOTION STUDY (3:05 – 3:45 | 40 Giây)
- **Hình ảnh Slide**: Biểu đồ Time-Motion Study trên 5 mô hình hộ kinh doanh thực tế. Thời gian lập sổ giảm từ 33h xuống 3,5h/tháng (-89,4%); Thời gian thẩm định ngân hàng rút ngắn từ 14–21 ngày xuống 2–3 ngày (-85%).
- **Lời thoại Diễn giả**:
  > *"Hiệu quả của giải pháp được kiểm chứng qua **Nghiên cứu Time-Motion Study** trên 5 mô hình hộ kinh doanh thực tế:
  >
  > - **Đối với Hộ kinh doanh & Đại lý thuế:** Giảm **89,4% thời gian lập sổ kế toán** (từ 33 giờ xuống còn 3,5 giờ/tháng), giúp 1 nhân viên kế toán quản lý được 100 hộ thay vì 25 hộ như trước.
  > - **Đối với Ngân hàng:** Giảm **87% giờ công thẩm định**, rút ngắn thời gian xử lý hồ sơ từ 14–21 ngày xuống còn **2–3 ngày**.
  >
  > Đây là những con số đo lường thực tế trên dữ liệu vận hành."*

---

### SLIDE 7: LỘ TRÌNH TẠO DÒNG TIỀN 3 GIAI ĐOẠN (3:45 – 4:20 | 35 Giây)
- **Hình ảnh Slide**: Sơ đồ 3 giai đoạn: Giai đoạn 1 (Tháng 1–6: B2B Đại lý Thuế 50k/HKD) -> Giai đoạn 2 (Tháng 6–12: B2C Pro HKD 79k–99k) -> Giai đoạn 3 (Năm 2–3: Phí API Ngân hàng).
- **Lời thoại Diễn giả**:
  > *"Về mô hình kinh doanh, chúng tôi không phụ thuộc vào dòng tiền ngân hàng trong giai đoạn đầu:
  >
  > - **Giai đoạn 1 (Tháng 1–6):** Cung cấp gói B2B SaaS cho các **Đại lý Thuế** với mức phí 45.000–60.000đ/HKD/tháng để tạo nguồn thu ngay và tiếp cận tệp khách hàng sẵn có.
  > - **Giai đoạn 2 (Tháng 6–12):** Cung cấp gói **B2C Pro** cho các chủ hộ kinh doanh (79.000–99.000đ/tháng) để tự động lập sổ kế toán và quản lý dòng tiền.
  > - **Giai đoạn 3 (Năm 2–3):** Thu phí xác minh API từ Ngân hàng khi triển khai các chương trình thử nghiệm chính thức."*

---

### SLIDE 8: ĐƠN VỊ KINH TẾ & DỰ PHÓNG TÀI CHÍNH (4:20 – 4:55 | 35 Giây)
- **Hình ảnh Slide**: Bảng dự phóng tài chính 3 năm: Năm 1 Doanh thu 885 Triệu VNĐ (Kịch bản đầu tư mở rộng); Năm 2 Doanh thu 6,08 Tỷ VNĐ; Năm 3 Doanh thu 26,98 Tỷ VNĐ. Các chỉ số: CAC 180k–250k, ARPU 540k–990k.
- **Lời thoại Diễn giả**:
  > *"Nhờ kênh phân phối qua Đại lý Thuế, chi phí tiếp cận khách hàng (CAC) ước tính chỉ ở mức **180.000 – 250.000 đồng/hộ**.
  >
  > Kịch bản tài chính cơ sở của chúng tôi được xây dựng trên nguyên tắc thận trọng: Chấp nhận đầu tư mở rộng trong năm đầu tiên để hoàn thiện sản phẩm và mở rộng mạng lưới đại lý thuế.
  >
  > Khi mạng lưới đạt quy mô 350 đại lý thuế và 25.000 hộ kinh doanh vào Năm 3, nền tảng sẽ đạt hiệu quả kinh tế vững chắc với dòng tiền hoạt động dương và tăng trưởng bền vững."*

---

### SLIDE 9: KHÁC BIỆT CẠNH TRANH & TUÂN THỦ PHÁP LÝ (4:55 – 5:30 | 35 Giây)
- **Hình ảnh Slide**: Bảng so sánh tính trung lập đa nguồn và các chứng chỉ tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 & Nghị định 356/2025/NĐ-CP (Điều 8), Thông tư 64/2024/TT-NHNN.
- **Lời thoại Diễn giả**:
  > *"Điểm khác biệt của BelieveLedger so với các phần mềm bán hàng đơn lẻ là **Tính Trung Lập**: Chúng tôi tổng hợp dòng tiền đa kênh từ nhiều tài khoản ngân hàng, POS và sàn TMĐT khác nhau.
  >
  > Hệ thống tuân thủ nghiêm ngặt **Luật Bảo vệ Dữ liệu Cá nhân 91/2025** và **Nghị định 356/2025/NĐ-CP (Điều 8)**: Dữ liệu chỉ được chia sẻ theo từng mục đích cụ thể có sự ủy quyền chủ động (Explicit Opt-in), thời hạn tối đa không quá 180 ngày theo Thông tư 64/2024/TT-NHNN và có quyền thu hồi tức thì (Instant Revocation).
  >
  > Chúng tôi khẳng định rõ: BelieveLedger là công cụ hỗ trợ ra quyết định (Decision Support Tool), không thay thế vai trò của CIC và quyền quyết định phê duyệt tín dụng của ngân hàng."*

---

### SLIDE 10: ĐỘI NGŨ THỰC THI & KẾT LUẬN (5:30 – 6:00 | 30 Giây)
- **Hình ảnh Slide**: Chân dung 4 thành viên sáng lập đại diện cho Công nghệ hệ thống, Khoa học dữ liệu, Quản trị rủi ro tín dụng và Kế toán thuế.
- **Lời thoại Diễn giả**:
  > *"Đội ngũ BelieveLedger là sự kết hợp giữa các kỹ sư công nghệ phân tán, chuyên gia khoa học dữ liệu, cán bộ quản trị rủi ro tín dụng ngân hàng và chuyên gia kế toán thuế.
  >
  > Chúng tôi tin rằng, việc chuẩn hóa dữ liệu dòng tiền không chỉ giúp 5,5 triệu hộ kinh doanh tuân thủ quy định kế toán mới, mà còn mở ra cơ hội tiếp cận dòng vốn ngân hàng chính thức một cách minh bạch và bền vững.
  >
  > Đặc biệt, hệ thống đã sẵn sàng 100% để Hội đồng Giám khảo trải nghiệm trực tiếp tại Cổng Đăng nhập với 8 kịch bản hồ sơ điển hình phân theo 3 phân hệ Hộ kinh doanh, Ngân hàng và Cơ quan thuế.
  >
  > Xin trân trọng cảm ơn Hội đồng Giám khảo!"*
