# TÀI LIỆU ĐẶC TẢ KỸ THUẬT & THIẾT KẾ TRẢI NGHIỆM NGƯỜI DÙNG CỔNG HỘ KINH DOANH BELIEVELEDGER (2026)
## TẬP TRUNG NGHIỆP VỤ HỘ KINH DOANH, BẢO TOÀN HỢP ĐỒNG API BACKEND VÀ ĐỒNG BỘ THỂ CHẾ NĂM 2026

---

**Dự án**: Nền tảng Đối soát Dữ liệu Tài chính & Hộ chiếu Tín dụng Hộ Kinh Doanh (BelieveLedger)  
**Bộ phận phụ trách**: Nhóm Kỹ thuật & Trải nghiệm Người dùng (Product Design & Engineering Team)  
**Thời điểm ban hành**: Tháng 09 năm 2026  
**Tài liệu tham chiếu pháp lý**: `docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`  
**Trạng thái văn bản**: Bản đặc tả kỹ thuật & giao diện người dùng (Technical & UI/UX Specification) — Phiên bản 2.3

---

## MỤC LỤC CHI TIẾT

1. [TÓM TẮT ĐIỀU HÀNH & PHÂN ĐỊNH PHẠM VI HỆ THỐNG](#1-tóm-tắt-điều-hành--phân-định-phạm-vi-hệ-thống)
   - 1.1. Mục Tiêu & Định Vị Phân Hệ Cổng Hộ Kinh Doanh
   - 1.2. Phân Định Ranh Giới Phân Hệ: Tách Biệt với Cổng Ngân Hàng và Cổng Thuế
   - 1.3. Bối Cảnh Thể Chế & Khung Pháp Lý Năm 2026
   - 1.4. Nguyên Tắc Thiết Kế: Tối Giản Lớp Hiển Thị, Chuẩn Hóa Xử Lý Lõi
2. [KHẢO SÁT THỰC ĐỊA & CÔNG THÁI HỌC BÁN HÀNG VIỆT NAM 2026](#2-khảo-sát-thực-địa--công-thái-học-bán-hàng-việt-nam-2026)
   - 2.1. Chuẩn hóa Khung Thể chế & Pháp luật Thực định 2026 (Đồng bộ 100% SSOT)
   - 2.2. Bảng Đối chiếu Thể chế Quản lý Hộ Kinh Doanh: Trước 2026 vs. Từ Năm 2026
   - 2.3. Khảo sát Chân dung & Môi trường Thao tác Thực tế của Tiểu thương
   - 2.4. Phản Hồi Giao Dịch Tại Quầy: Cơ Chế Sự Kiện SSE & Biểu Ngữ Thông Báo Trực Quan
   - 2.5. Phân Nhóm Ba Nhu Cầu Vận Hành Cốt Lõi Của Hộ Kinh Doanh
3. [BÁO CÁO KIỂM TOÁN HIỆN TRẠNG GIAO DIỆN & MÃ NGUỒN CỔNG HKD](#3-báo-cáo-kiểm-toán-hiện-trạng-giao-diện--mã-nguồn-cổng-hkd)
   - 3.1. Danh Mục 15 Điểm Nghẽn Nhận Thức & Vị Trí Mã Nguồn Cần Chuẩn Hóa
   - 3.2. Rà soát Số liệu Giả lập, Mock ngầm & Xóa bỏ Xung đột Định danh Profile
   - 3.3. Kiểm toán Sai lệch Văn bản Pháp lý đối chiếu Kim chỉ nam SSOT 2026
   - 3.4. Đánh giá Responsive, Công thái học Ngón cái (Thumb Zone) & Chế độ Ngoài Trời
4. [THIẾT KẾ KIẾN TRÚC CHẾ ĐỘ KÉP TINH GỌN (DUAL-MODE ARCHITECTURE)](#4-thiết-kế-kiến-trúc-chế-độ-kép-tinh-gọn-dual-mode-architecture)
   - 4.1. Triết lý Phân tách Lớp Hiển thị (Presentation-Layer Mode Partitioning)
   - 4.2. Đặc tả Chế độ Bình Dân (Merchant Mode - Mặc định) & Chế Độ Ẩn Số Liệu Bảo Mật
   - 4.3. Đặc tả Chế độ Chuyên Gia (Pro Mode) & Cơ chế Tự Động Hết Hạn Phiên (Session Timeout 30 Phút)
   - 4.4. Mã nguồn Kỹ thuật: `DualModeContext.tsx` với Session Timeout & Đồng bộ Đa Tab
   - 4.5. Lớp Chuyển Đổi Dữ Liệu `merchantSelectors.ts`: Thay Thế `rev / 30`, Tính Doanh Thu Thực từ `todayTransactions` & Giám Sát Ngưỡng 1 Tỷ (NĐ 141/2026)
   - 4.6. Đặc Tả Mô-đun Gợi Ý Gói Vay Thông Minh (Smart Loan Matching) & Động Cơ Tính Trả Góp An Toàn FCFDS
   - 4.7. Kiến Trúc Shell-Intact Progressive Loading: Triệt Tiêu Flash of Empty State (FOES) Trên Toàn Bộ 12 Trang Cổng HKD
   - 4.8. Kiến Trúc Triệt Tiêu Dual Scrollbars & Tối Ưu Hóa Cuộn Điều Hướng (`overflow-x: clip` & Wheel/Keyboard Navigation)
5. [TỪ ĐIỂN GIAO TIẾP BÌNH DÂN (MICRO-COPY DICTIONARY)](#5-từ-điển-giao-tiếp-bình-dân-micro-copy-dictionary)
   - 5.1. Nguyên Tắc Chuẩn Hóa Thuật Ngữ Giao Diện
   - 5.2. Bảng Ma trận Chuyển đổi 20 Thuật ngữ Hàn lâm sang Ngôn ngữ Thực tiễn
6. [BẢN VẼ WIREFRAMES CHI TIẾT & LUỒNG HÀNH ĐỘNG CỐT LÕI <= 3 CHẠM](#6-bản-vẽ-wireframes-chi-tiết--luồng-hành-động-cốt-lõi--3-chạm)
   - 6.1. Bản vẽ Wireframe 5 Màn hình Chế độ Bình Dân (Mobile 1-Column Scroll & Bottom Nav 48px)
     + Màn hình 1: Tổng quan Doanh thu & Thông báo Giao dịch Quầy (Route: `/dashboard`)
     + Màn hình 2: Hạn Mức Tín Dụng Tham Khảo & Gợi Ý Gói Vay (Route: `/passport`)
     + Màn hình 3: Quản Lý Sổ Sách Thuế & Phân Loại Ngành Nghề S2a (Route: `/books`)
     + Màn hình 4: Lịch Sử Dòng Tiền & Cập Nhật Giao Dịch (Route: `/transactions`)
     + Màn hình 5: Quản Lý Chia Sẻ Dữ Liệu Tín Dụng & Thu Hồi Quyền (Route: `/consent`)
   - 6.2. Thiết kế Chi tiết 4 Luồng Hành động Trọng tâm Tối đa 3 Bước Thao tác
     + Luồng A: Cập nhật doanh thu thực nhận & Biểu ngữ thông báo (1 thao tác)
     + Luồng B: Tra cứu hạn mức tín dụng & Lựa chọn khoản vay (2 thao tác)
     + Luồng C: Ủy quyền chia sẻ dữ liệu tín dụng & Thu hồi quyền (3 thao tác)
     + Luồng D: Xuất sổ kế toán S1a/S2a kèm phân loại nhóm ngành (2 thao tác)
   - 6.3. Bản Vẽ Wireframe & Công Thái Học Cổng Xác Thực (Route `/login`): 3 Segmented Tabs Cho 8 Demo Personas & Chống Sai Lệch Số Liệu
   - 6.4. Bản Vẽ Wireframe Cổng Đăng Ký Tài Khoản Mới (Route `/register`): Tuân Thủ OWASP, Luật 91/2025, NĐ 141/2026 & 4 Nhóm Ngành TT 40/2021
7. [KẾ HOẠCH TRIỂN KHAI SHIFT-LEFT & KẾT QUẢ KIỂM THỬ THỰC NGHIỆM](#7-kế-hoạch-triển-khai-shift-left--kết-quả-kiểm-thử-thực-nghiệm)
   - 7.1. Giai đoạn 1 (Tuần 1 - 2): Shift-Left `DualModeContext`, Chuẩn hóa Micro-copy, Sửa Pre-ticked Consent & Nút 48px
   - 7.2. Giai đoạn 2 (Tuần 3 - 4): Tích hợp SSE, Chế Độ Ẩn Số Liệu, Bottom Nav Bar & Tối Ưu Độ Tương Phản
   - 7.3. Giai đoạn 3 (Tuần 5 - 6): Đóng gói Digital Cashflow Dossier, Kiểm Thử Hệ Thống (172/172 Pass) & Nghiệm thu
8. [MA TRẬN ĐỐI SOÁT MÃ NGUỒN THỰC TẾ & CĂN CỨ PHÁP LÝ 2026](#8-ma-trận-đối-soát-mã-nguồn-thực-tế--căn-cứ-pháp-lý-2026)
   - 8.1. Ma Trận Đối Soát Đường Dẫn Tệp Tin & Dòng Mã Nguồn Thực Tế Trong Codebase
   - 8.2. Ma trận Đối soát Căn cứ Quy phạm Pháp luật Thực định Việt Nam 2026
9. [TỔNG KẾT & CAM KẾT CHẤT LƯỢNG KỸ THUẬT](#9-tổng-kết--cam-kết-chất-lượng-kỹ-thuật)

---

## 1. TÓM TẮT ĐIỀU HÀNH & PHÂN ĐỊNH PHẠM VI HỆ THỐNG

### 1.1. Mục Tiêu & Định Vị Phân Hệ Cổng Hộ Kinh Doanh
Cổng Hộ Kinh Doanh BelieveLedger (**HKD Portal**) được thiết kế chuyên biệt cho chủ hộ kinh doanh (cửa hàng tạp hóa, quán ăn F&B, tiệm dịch vụ, tiểu thương bán lẻ). 

Đối tượng sử dụng chính là các chủ cơ sở kinh doanh cá thể, thường thao tác trực tiếp trên thiết bị di động tại quầy bán hàng. Do đó, Cổng HKD loại bỏ các thuật ngữ chuyên ngành tài chính phức tạp, tập trung cung cấp thông tin rõ ràng, dễ hiểu nhằm giải đáp 3 nhu cầu vận hành thường nhật:
1. **Theo dõi tiền thực nhận trong ngày**: Nắm bắt dòng tiền thực tế về tài khoản qua mã VietQR và tiền mặt ghi nhận tại quầy.
2. **Ước tính phương án vay vốn kinh doanh**: Tính toán hạn mức vay phù hợp và số tiền trả góp hàng tháng (cả gốc và lãi) tương ứng với quy mô doanh thu, giúp hộ kinh doanh chủ động kế hoạch tài chính.
3. **Quản lý dữ liệu doanh thu phục vụ lập sổ sách thuế**: Tự động tổng hợp số liệu doanh thu phục vụ kê khai và xuất sổ sách kế toán theo quy định hiện hành sau khi bãi bỏ hình thức thuế khoán.

### 1.2. Phân Định Ranh Giới Phân Hệ: Tách Biệt với Cổng Ngân Hàng và Cổng Thuế
Hệ thống BelieveLedger phân định ranh giới chức năng rõ ràng giữa các phân hệ:
- **Cổng Ngân Hàng (Bank Portal / Underwriting Workspace)**: Là phân hệ dành riêng cho cán bộ tín dụng và thẩm định rủi ro tại các ngân hàng thương mại, do một nhóm phụ trách độc lập phát triển. Các thành phần như ma trận đối soát tam giác $O(N)$, chỉ số rủi ro DSCR/FCFDS, bảng kịch bản stress-test và biên bản thẩm định nội bộ (Executive Underwriting Memo) thuộc phạm vi của Cổng Ngân Hàng và không nằm trong phạm vi phát triển của Cổng HKD.
- **Cổng Thuế (Tax Portal / Inspection Dashboard)**: Là phân hệ giám sát dành cho cơ quan quản lý. Tính năng phân tích dữ liệu tổng hợp ẩn danh K-Anonymity ($K \ge 5$) thông qua endpoint `/api/v1/tax/anonymous-report` yêu cầu quyền hạn chuyên biệt (`require_roles(UserRole.TAX, UserRole.ADMIN)`). Do đó, bảng phân tích K-Anonymity thuộc về Cổng Thuế và không hiển thị trên Cổng HKD.
- **Phạm vi Chức năng Của Cổng HKD**: Hỗ trợ hộ kinh doanh theo dõi doanh thu thực tế, lập sổ kế toán theo mẫu biểu quy định, và thực hiện ủy quyền chia sẻ dữ liệu dòng tiền (Consent) cho ngân hàng khi có nhu cầu vay vốn. Khi chia sẻ, hệ thống cung cấp bản **Hồ sơ Dòng tiền Vay vốn Điện tử (Digital Cashflow Dossier)** tóm lược minh bạch theo đúng phạm vi được người dùng phê duyệt.

### 1.3. Bối Cảnh Thể Chế & Khung Pháp Lý Năm 2026
Hệ thống vận hành theo khung pháp lý áp dụng từ ngày 01/01/2026 (tham chiếu tài liệu `docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`):
1. **Bãi bỏ thuế khoán từ ngày 01/01/2026** theo Khoản 6 Điều 10 Nghị quyết số 198/2025/QH15 của Quốc hội và Nghị định số 141/2026/NĐ-CP của Chính phủ. Chuyển đổi phương thức quản lý sang tự kê khai theo doanh thu thực tế. Khoản 7 Điều 10 Nghị quyết số 198/2025/QH15 đồng thời bãi bỏ lệ phí môn bài đối với hộ kinh doanh.
2. **Nâng ngưỡng miễn thuế lên 01 tỷ đồng/năm**: Hộ kinh doanh có doanh thu từ 1 tỷ đồng/năm trở xuống thuộc diện miễn thuế GTGT và thuế TNCN theo Nghị định số 68/2026/NĐ-CP và Nghị định số 141/2026/NĐ-CP.
3. **Áp dụng Hóa đơn điện tử máy tính tiền** có kết nối dữ liệu với cơ quan thuế đối với các hộ có doanh thu trên 01 tỷ đồng/năm (theo Nghị định 123/2020/NĐ-CP, Thông tư 78/2021/TT-BTC và Nghị định 141/2026/NĐ-CP).
4. **Chế độ kế toán hộ kinh doanh theo Thông tư số 152/2025/TT-BTC**: Có hiệu lực từ 01/01/2026, thay thế Thông tư 88/2021/TT-BTC; ban hành mẫu **S1a-HKD** (doanh thu cho hộ $\le 1$ tỷ) và mẫu **S2a-HKD** (tính thuế theo % cho hộ $> 1$ tỷ); thời hạn lưu trữ điện tử tối thiểu 05 năm.
5. **Quy định về dữ liệu cá nhân và tín dụng số**: **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** và **Nghị định số 356/2025/NĐ-CP** (hiệu lực từ 01/01/2026) quy định về sự đồng thuận tự nguyện của chủ thể dữ liệu, không sử dụng tính năng tích chọn sẵn và quyền thu hồi ủy quyền; **Luật Các tổ chức tín dụng số 32/2024/QH15** tạo cơ sở cho việc thẩm định tín dụng điện tử; **Thông tư số 64/2024/TT-NHNN** quy định chuẩn Open API ngành ngân hàng với thời hạn chia sẻ dữ liệu tối đa không quá 180 ngày; **Nghị định số 94/2025/NĐ-CP** về cơ chế thử nghiệm có kiểm soát (Sandbox) trong lĩnh vực ngân hàng.

### 1.4. Nguyên Tắc Thiết Kế: Tối Giản Lớp Hiển Thị, Chuẩn Hóa Xử Lý Lõi
- **Tối giản lớp hiển thị (Presentation Layer)**: Ở chế độ mặc định (Chế độ Bình Dân - Merchant Mode), giao diện sử dụng ngôn ngữ trực quan, bám sát nghiệp vụ bán hàng thực tế. Các thao tác cốt lõi được thiết kế hoàn tất trong tối đa 3 bước. Giao diện được tối ưu cho màn hình điện thoại di động với vùng chạm chuẩn công thái học và phương án tương phản phù hợp điều kiện ánh sáng ngoài trời.
- **Chuẩn hóa xử lý tầng lõi (Robust Core)**: Các quy trình tính toán đối soát dữ liệu (đối chiếu giao dịch, thuật toán băm SHA-256, Merkle Tree RFC 6962, xác định dòng tiền tự do FCFDS có tính đến chi phí sinh hoạt gia đình theo 4 vùng kinh tế) được thực thi tại tầng backend. Hợp đồng API hiện hữu được giữ nguyên (Zero Breaking Changes). Chế độ Chuyên Gia (Pro Mode) hỗ trợ kiểm tra chi tiết các chỉ số kỹ thuật khi có sự tham gia của kế toán dịch vụ, kèm cơ chế tự động chuyển về chế độ mặc định sau 30 phút không hoạt động để tránh thao tác nhầm lẫn.

---

## 2. KHẢO SÁT THỰC ĐỊA & CÔNG THÁI HỌC BÁN HÀNG VIỆT NAM 2026

### 2.1. Chuẩn hóa Khung Thể chế & Pháp luật Thực định 2026 (Đồng bộ 100% SSOT)
Toàn bộ các quy định trong đề án được đối chiếu chuẩn xác với Kim chỉ nam pháp lý `docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`:
- **Nghị quyết số 198/2025/QH15**: Bãi bỏ thuế khoán (Khoản 6 Điều 10); Bãi bỏ lệ phí môn bài (Khoản 7 Điều 10); Cung cấp nền tảng số, phần mềm kế toán dùng chung miễn phí (Khoản 3 Điều 12).
- **Nghị định số 141/2026/NĐ-CP & NĐ 68/2026/NĐ-CP**: Miễn thuế GTGT & TNCN cho doanh thu $\le 1$ tỷ đồng/năm. Bắt buộc áp dụng HĐĐT máy tính tiền cho doanh thu $> 1$ tỷ đồng/năm.
- **Quyết định số 844/QĐ-BTC năm 2026**: Bãi bỏ 04 thủ tục hành chính về thuế khoán.
- **Thông tư số 152/2025/TT-BTC**: Thay thế hoàn toàn Thông tư 88/2021/TT-BTC; quy định mẫu S1a-HKD (hộ không chịu thuế) và S2a-HKD (hộ nộp thuế theo %); quy định lưu trữ 5 năm.
- **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & NĐ 356/2025/NĐ-CP**: Luật hóa quyền riêng tư dữ liệu cá nhân; quy định Opt-in Consent từng mục đích cụ thể, cấm mặc định tích chọn sẵn, quyền thu hồi tức thì.
- **Luật Các TCTD số 32/2024/QH15 & TT 64/2024/TT-NHNN**: Cho vay điện tử dựa trên dữ liệu dòng tiền; Open API tối đa $\le 180$ ngày.
- **Nghị định số 94/2025/NĐ-CP & TT 19/2026/TT-NHNN**: Sandbox Fintech cho Credit Scoring.
- **Luật Giao dịch điện tử số 20/2023/QH15 & NĐ 52/2024/NĐ-CP**: Công nhận thông điệp dữ liệu, dấu vết kiểm toán số và thanh toán không dùng tiền mặt.

### 2.2. Bảng Đối chiếu Thể chế Quản lý Hộ Kinh Doanh: Trước 2026 vs. Từ Năm 2026

| Tiêu chí Thể chế | Trước Năm 2026 (Giai đoạn Cũ) | Từ Ngày 01/01/2026 (Hiện hành Chuẩn hóa) | Căn cứ Pháp lý Chuẩn mực SSOT |
| :--- | :--- | :--- | :--- |
| **Hình thức Quản lý Thuế** | Thuế khoán chiếm ~76% số hộ; mức thuế do hội đồng tư vấn thuế xã/phường ấn định định kỳ. | **Xóa bỏ hoàn toàn thuế khoán**. 100% hộ kinh doanh chuyển sang tự kê khai theo doanh thu thực tế. | Khoản 6 Điều 10 NQ 198/2025/QH15; NĐ 141/2026/NĐ-CP; QĐ 844/QĐ-BTC |
| **Lệ phí Môn bài** | Nộp 300.000đ - 1.000.000đ/năm vào đầu mỗi năm tài chính. | **Chính thức bãi bỏ**, không còn thu lệ phí môn bài đối với HKD. | Khoản 7 Điều 10 NQ 198/2025/QH15 |
| **Ngưỡng Doanh thu Miễn thuế** | 100 triệu đồng/năm (rất thấp, phần lớn HKD đều vượt ngưỡng trên thực tế). | **Nâng lên 01 tỷ đồng/năm**. Doanh thu năm $\le 1$ tỷ đồng được miễn toàn bộ thuế GTGT và TNCN. | Điều 1 NĐ 141/2026/NĐ-CP sửa đổi NĐ 68/2026/NĐ-CP |
| **Hóa đơn Điện tử** | Khuyến khích sử dụng; chỉ áp dụng bắt buộc với một số chuỗi bán lẻ tại đô thị lớn. | **Bắt buộc áp dụng HĐĐT có mã hoặc HĐĐT máy tính tiền** cho mọi hộ có doanh thu $> 1$ tỷ đồng/năm. | Khoản 2 Điều 1 NĐ 141/2026/NĐ-CP; NĐ 123/2020; TT 78/2021 |
| **Chế độ Kế toán & Sổ sách** | Áp dụng 7 mẫu sổ rườm rà theo Thông tư số 88/2021/TT-BTC. | **Áp dụng Thông tư số 152/2025/TT-BTC** (tối giản: hộ $\le 1$ tỷ dùng duy nhất mẫu S1a-HKD; hộ nộp theo % dùng mẫu S2a-HKD). | Khoản 2 Điều 8 TT 152/2025/TT-BTC (bãi bỏ hoàn toàn TT 88/2021) |
| **Bảo vệ Dữ liệu Cá nhân** | Chỉ có Nghị định số 13/2023/NĐ-CP (văn bản dưới luật). | **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định 356/2025/NĐ-CP** (luật hóa cấp Quốc hội). | Luật 91/2025/QH15; NĐ 356/2025/NĐ-CP; NĐ 13/2023/NĐ-CP |
| **Thẩm định Tín dụng Vốn vay** | Bắt buộc thế chấp bất động sản (sổ đỏ); sao kê giấy ngân hàng; thẩm định thủ công 2-3 tuần. | **Vay số dựa trên dòng tiền giao dịch thực tế**, thẩm định điện tử qua Open API ($\le 180$ ngày) và Sandbox. | Luật Các TCTD số 32/2024/QH15; TT 64/2024/TT-NHNN; NĐ 94/2025/NĐ-CP |

### 2.3. Khảo sát Chân dung & Môi trường Thao tác Thực tế của Tiểu thương
Khảo sát đặc thù vận hành của 4 nhóm hộ kinh doanh phổ biến tại các đô thị:
1. **Chủ quán F&B (Quán ăn, Cà phê, Trà sữa, Bún phở)**:
   - *Môi trường*: Nhịp độ phục vụ nhanh trong giờ cao điểm, tiếng ồn tại quầy thanh toán lớn, người thao tác thường xuyên bận tay.
   - *Hành vi*: Cần xác nhận thông tin tiền về nhanh chóng để hoàn tất đơn hàng và giải tỏa khu vực phục vụ.
2. **Tiệm Tạp hóa / Cửa hàng bán lẻ gia đình**:
   - *Môi trường*: Quầy thu ngân diện tích nhỏ, phục vụ liên tục trong ngày, màn hình điện thoại dễ bị chói dưới ánh sáng tự nhiên cửa hàng.
   - *Hành vi*: Thường nhìn lướt nhanh màn hình để đối chiếu tổng tiền, hạn chế các thao tác kéo trượt nhiều bước.
3. **Cửa hàng Bán lẻ Thời trang, Đồ gia dụng**:
   - *Môi trường*: Kết hợp bán hàng tại quầy và giao nhận qua đơn vị vận chuyển, phát sinh dòng tiền đa kênh (chuyển khoản VietQR, tiền mặt, tiền thu hộ COD).
   - *Hành vi*: Cần bóc tách rõ doanh thu bán hàng với các giao dịch tài chính cá nhân hoặc luân chuyển nội bộ.
4. **Tiểu thương Chợ Truyền thống & Dịch vụ Đời sống**:
   - *Môi trường*: Đa số người dùng có thói quen sử dụng cỡ chữ lớn trên điện thoại di động (Font Scaling 125%–140%).
   - *Hành vi*: Rất chú trọng tính bảo mật thông tin tài chính; e ngại việc lộ số dư tài khoản hay doanh thu tổng khi đưa màn hình cho khách xem.

### 2.4. Phản Hồi Giao Dịch Tại Quầy: Cơ Chế Sự Kiện SSE & Biểu Ngữ Thông Báo Trực Quan
Thực tế tại quầy thanh toán cho thấy các hạn chế kỹ thuật của mô hình web truyền thống:
- **Hạn chế của Autoplay Policy và môi trường tiếng ồn**: Các trình duyệt di động (Chrome, Safari) giới hạn quyền tự động phát âm thanh nếu không có tương tác chủ động từ người dùng (`NotAllowedError`). Đồng thời, môi trường ồn ào tại quầy khiến âm thanh thông báo trên điện thoại dễ bị bỏ lọt.
- **Độ trễ cập nhật dữ liệu**: Mô hình polling định kỳ hoặc lưu cache phía client có thể tạo độ trễ hiển thị giao dịch VietQR vừa phát sinh, gây khó khăn cho việc xác nhận thanh toán tại chỗ.
- **Giải pháp Công nghệ & Giao diện Trực quan**:
  1. **Đồng bộ sự kiện thời gian thực qua Server-Sent Events (SSE)**:
     - Duy trì kết nối SSE liên tục: `GET /api/v1/events/transactions`. Khi cổng thanh toán ghi nhận giao dịch thành công, backend đẩy sự kiện trực tiếp tới trình duyệt trong thời gian ngắn ($< 500$ms), tự động cập nhật danh sách `todayTransactions` mà không cần tải lại toàn bộ trang.
  2. **Biểu ngữ thông báo trực quan tầm gần (Visual Flash Overlay)**:
     - Khi nhận sự kiện giao dịch mới: Kích hoạt dải biểu ngữ thông báo ở đỉnh màn hình với nền xanh đậm `#064E3B`, viền sáng, chữ trắng cỡ lớn **28px Bold**:
       `[ 🟢 +35.000 đ | Bàn 3 - VietQR THÀNH CÔNG ]`
     - Biểu ngữ duy trì trong 3 giây trước khi tự động kết chuyển vào danh sách lịch sử, hỗ trợ chủ cơ sở dễ dàng quan sát từ cự ly quầy thanh toán.
  3. **Hiển thị trạng thái kết nối thiết bị thông báo**:
     - Hiển thị biểu tượng `[🔊 Đã đồng bộ loa thông báo]` xác nhận phần mềm đã kết nối với thiết bị loa bán hàng vật lý tại quầy (nếu cơ sở có trang bị).

### 2.5. Phân Nhóm Ba Nhu Cầu Vận Hành Cốt Lõi Của Hộ Kinh Doanh

```
               BA NHU CẦU VẬN HÀNH CỐT LÕI CỦA HỘ KINH DOANH
                                      ▲
                                     / \
                                    /   \
                                   /  1  \
                                  / Dòng  \
                                 /  tiền   \
                                /  hôm nay  \
                               /_____________\
                              /               \
                             /  2           3  \
                            / Nguồn         Sổ  \
                           /  vốn           kế   \
                          /   kinh          toán  \
                         /   doanh          thuế   \
                        /___________________________\
```

1. **Trọng tâm 1: Dòng tiền thực nhận trong ngày (Daily Real Cashflow)**:
   - Thay thế các chỉ số hạch toán phức tạp bằng **Dòng tiền thực thu trong ngày**.
   - Tính toán trực tiếp từ các giao dịch thành công trong ngày (`todayTransactions`), phân loại rõ ràng giữa khoản thu qua VietQR và tiền mặt ghi nhận tại quầy.
   - Hỗ trợ **Chế độ Bảo mật Hiển thị Doanh thu (Privacy Display Mode)**: Cho phép ẩn nhanh các con số tiền tệ thành định dạng `•••••••• đ` nhằm bảo vệ thông tin kinh doanh khi thao tác trước mặt khách hàng.
2. **Trọng tâm 2: Tiếp cận nguồn vốn kinh doanh an toàn (Responsible Financing)**:
   - Định hướng Hộ chiếu tín dụng thành công cụ giải đáp rõ ràng nhu cầu vốn: *"Cơ sở có thể tiếp cận hạn mức vay lưu động bao nhiêu? Mức trả góp hàng tháng (cả gốc và lãi) là bao nhiêu để cân đối với dòng tiền thặng dư thực tế?"*.
   - Sử dụng **4 thẻ lựa chọn hạn mức cố định (Preset Chips)** với kích thước tiêu chuẩn 48px: `[ 30 Triệu ]`, `[ 50 Triệu ]`, `[ 100 Triệu ]`, `[ Tối Đa (150Tr) ]`.
   - Minh bạch số tiền trả góp hàng tháng cố định và so khớp mức độ an toàn so với dòng tiền lời sau chi phí sinh hoạt.
3. **Trọng tâm 3: Quản lý sổ sách và theo dõi ngưỡng doanh thu thuế (Tax Tracking & Compliance)**:
   - Tự động hóa quá trình ghi nhận doanh thu hàng ngày, tạo cơ sở cho việc lập sổ kế toán theo quy định hiện hành.
   - Giám sát doanh thu tích lũy cả năm so với mốc 1 tỷ đồng theo Nghị định 141/2026/NĐ-CP theo 3 trạng thái:
     + **Diện không chịu thuế (`safe`)**: Doanh thu $< 800$ triệu đồng, thuộc diện miễn thuế GTGT & TNCN, áp dụng mẫu S1a-HKD theo Thông tư 152/2025/TT-BTC.
     + **Mức cảnh báo sớm (`near_threshold`)**: Doanh thu đạt từ 800 triệu đến dưới 1 tỷ đồng (đạt 80% ngưỡng), cung cấp thông tin hướng dẫn chuẩn bị kết nối hóa đơn điện tử máy tính tiền khi đạt mốc.
     + **Diện tính thuế theo tỷ lệ (`taxable`)**: Doanh thu $\ge 1$ tỷ đồng, hướng dẫn áp dụng hóa đơn điện tử máy tính tiền và chuyển sang mẫu sổ S2a-HKD nộp thuế theo % doanh thu, kèm hộp thoại chọn nhóm ngành nghề tương ứng.

---

## 3. BÁO CÁO KIỂM TOÁN HIỆN TRẠNG GIAO DIỆN & MÃ NGUỒN CỔNG HKD

### 3.1. Danh Mục 15 Điểm Nghẽn Nhận Thức & Vị Trí Mã Nguồn Cần Chuẩn Hóa
Bảng đối soát dưới đây tổng hợp 15 điểm cần tinh chỉnh kèm vị trí tệp tin và số dòng code tương ứng trong thư mục `frontend/src/`, làm cơ sở cho việc chuẩn hóa giao diện:

| STT | Vị trí Tệp & Dòng Mã Nguồn | Đoạn Mã Trong Codebase | Đánh Giá Mức Độ Phù Hợp | Giải Pháp Chuẩn Hóa |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `frontend/src/components/StressTestView.tsx:273-274` | `<span className="font-semibold">Hệ Số Phục Vụ Nợ (DSCR)</span>`<br>`<span className="text-[0.6875rem] font-mono">Chuẩn: ≥ 1.5x</span>` | Chỉ số DSCR là thuật ngữ thẩm định chuyên môn ngân hàng, gây khó hiểu cho người dùng phổ thông. | Chuyển thành "Khả năng trả nợ an toàn" ở Chế độ Bình Dân; chỉ hiển thị DSCR ở Chế độ Chuyên Gia. |
| **2** | `frontend/src/components/StressTestView.tsx:375` & `dòng 126, 379` | `<th className="p-3 text-center">Hệ số DSCR</th>`<br>`DSCR < 1.0 cảnh báo dòng tiền không đủ bù đắp nghĩa vụ nợ` | Bảng kịch bản 7 cột chứa nhiều tham số rủi ro chuyên môn, không cần thiết cho nhu cầu xem nhanh tại quầy. | Đưa bảng chi tiết xuống Chế độ Chuyên Gia; Chế độ Bình Dân chỉ hiển thị thẻ tóm tắt trạng thái an toàn. |
| **3** | `frontend/src/components/ExecutiveUnderwritingMemo.tsx:208, 213, 217` | `3. Sức Chịu Đựng Rủi Ro (DSCR)`<br>`DSCR Kịch bản Cơ sở: 2.40x`<br>`DSCR Giảm 25% Doanh thu: 1.30x` | Nội dung thuộc biên bản thẩm định nội bộ ngân hàng, không phù hợp hiển thị trực diện trên cổng HKD. | Đóng gói thành "Hồ sơ Dòng tiền Vay vốn Điện tử" cho hộ kinh doanh; chuyển bảng chi tiết sang Chế độ Chuyên Gia. |
| **4** | `frontend/src/pages/PassportPage.tsx:724, 782-784` | `<h3 ...>Bóc Tách Khả Năng Trả Nợ FCFDS & Chốt An Toàn</h3>`<br>`Dòng Tiền Tự Do FCFDS: {fmtVND(fcfdsValue)}/th` | FCFDS là chỉ số tài chính kỹ thuật, cần được diễn giải rõ ràng theo thực tế thu chi sinh hoạt gia đình. | Chuyển thành "Tiền lời thực tế sau chi tiêu gia đình" theo Bảng Từ Điển Micro-copy. |
| **5** | `frontend/src/pages/PassportPage.tsx:787-788, 792, 797` | `Đệm mùa vụ: -{(seasonalHaircut * 100).toFixed(0)}%`<br>`Hạn Mức An Toàn 12T (Lvay)`<br>`RC: {fmtVND(repaymentCapacity)}/th (Hệ số 70%)` | Các ký hiệu viết tắt chuyên môn (NCF, Lvay, RC, Haircut) gây cản trở tiếp nhận thông tin. | Chuyển thành "Dự phòng mùa vắng khách" và "Số tiền ngân hàng có thể cho vay". |
| **6** | `frontend/src/pages/ForecastPage.tsx:247, 257` | `Mức đáy dòng tiền dự kiến (Khoảng cận dưới)`<br>`Mức chịu đựng rủi ro tối thiểu theo kịch bản thận trọng (Stress-test)` | Khái niệm "Khoảng cận dưới" và "Stress-test" mang tính lý thuyết thống kê. | Chuyển thành "Mức bán thấp nhất dự kiến" bằng ngôn ngữ trực quan. |
| **7** | `frontend/src/pages/ForecastPage.tsx:265, 340, 415` | `Phương pháp: {data.method \|\| 'Phân tích chuỗi thời gian'}`<br>`<span>Dải tin cậy 95%</span>`<br>`Khoảng tin cậy 95% [Cận dưới — Cận trên]` | Backend trả về mô hình ARIMA; thuật ngữ dải tin cậy 95% chưa gần gũi với người dùng phổ thông. | Chuyển thành "Dự kiến doanh thu kỳ tới" và "Vùng dao động thu chi dự kiến". |
| **8** | `frontend/src/components/AuditTrailModal.tsx:356, 465` | `{ id: 'merkle', label: 'Cây Merkle RFC 6962 & Thẩm tra O(log N)', ... }`<br>`Két Sắt Mật Mã Merkle: Bảo Vệ Bí Mật Kinh Doanh` | Cây Merkle và RFC 6962 thuộc về tầng mật mã, không cần thiết nhấn mạnh trên giao diện chính. | Đổi nhãn thành "Dấu niêm phong số chống sửa đổi"; đưa công cụ duyệt cây vào Chế độ Chuyên Gia. |
| **9** | `frontend/src/components/AuditTrailModal.tsx:518, 546, 610, 781` | `Bật Cây Merkle RFC 6962, chạy thẩm tra O(log N)` (dòng 518)<br>`RFC 6962 Standard` (dòng 546)<br>`Prefix 0x00 (RFC 6962)` (dòng 610)<br>`O(log₂ N) = {merkleProof.proofLength} phép băm` (dòng 781) | Chi tiết độ phức tạp thuật toán O(log N) và tiền tố băm nhị phân lá `0x00` phơi bày sâu kỹ thuật tầng hạ tầng. | Đổi nhãn hiển thị thành "Chứng nhận toàn vẹn dữ liệu số"; đưa mã băm `0x00` và độ phức tạp tính toán vào Chế độ Chuyên Gia phục vụ kiểm toán độc lập. |
| **10**| `frontend/src/components/CrossReferenceMatrix.tsx:63` & `frontend/src/components/AuditTrailModal.tsx:838` | `Ma Trận Đối Soát Chéo 3 Bên (3-Way Triangulation Engine)` (CrossReferenceMatrix:63)<br>`Quy Tắc Đối Soát Triangulation Đã Chạy` (AuditTrailModal:838) | "Triangulation" là thuật ngữ kỹ thuật mượn tiếng Anh. File `CrossReferenceMatrix.tsx` dài 296 dòng hiển thị ma trận; danh sách quy tắc đối soát nằm ở dòng 838 của `AuditTrailModal.tsx`. | Đổi thành "Đối chiếu chéo 3 nguồn dữ liệu (Bán hàng – Ngân hàng – Hóa đơn)" ở Chế độ Bình Dân; hiển thị ma trận và 4 tầng quy tắc đối soát khi chuyển sang Chế độ Chuyên Gia. |
| **11**| `frontend/src/components/CrossReferenceMatrix.tsx:278, 288-289` | `{matrixData.benford_status === 'RETAIL_EXEMPT' ? 'MIỄN TRỪ BENFORD' : ...}`<br>`Menu F&B giá cố định được miễn trừ Benford...` | Nhãn in hoa "MIỄN TRỪ BENFORD" là thuật ngữ kiểm toán chuyên sâu, dễ gây băn khoăn cho chủ cơ sở. | Thay bằng nhãn trạng thái trực quan: "Dòng tiền bán lẻ chuẩn mực, không có dấu hiệu bất thường". |
| **12**| `frontend/src/components/CrossReferenceMatrix.tsx:186, 204, 207` | `Dải Giá Đơn Hàng (TSR)`<br>`(Median đơn)`<br>`Dải IQR: {matrixData.retail_audit?.tsr ? ...} \| Dị biệt: ...%` | Các chỉ số phân vị Tukey Boxplot (Median, Q1, Q3, IQR) mang tính học thuật thống kê. | Đổi thành "Giá trị trung bình mỗi đơn hàng của quán" và "Khoảng giá khách hay mua". |
| **13**| `frontend/src/pages/UploadPage.tsx:339, 343` | `<span ...>Ngưỡng MAD</span>`<br>`Ngưỡng MAD tính trên toàn file.` | MAD (Median Absolute Deviation) là độ lệch tuyệt đối trung vị; người dùng phổ thông khó nắm bắt. | Đổi thành "Mức độ lệch chuẩn giao dịch" kèm câu giải thích bằng tiếng Việt trực quan. |
| **14**| `frontend/src/components/ExplainableAIPanel.tsx:116, 119, 209, 281` | `Giải Trình AI & Chẩn Đoán Gốc (XAI)`<br>`Trọng Số Đóng Góp Yếu Tố (SHAP-Like Attribution)`<br>`Quy trình phê duyệt Human-In-The-Loop (HITL)` | Các từ XAI, SHAP-Like Attribution, HITL là thuật ngữ chuyên ngành học máy. | Chuyển thành "Lý do hệ thống cảnh báo khoản tiền này" và nhãn nút hành động "Tôi xác nhận khoản này". |
| **15**| `frontend/src/pages/ConsentPage.tsx:107` | `desc: 'Chỉ số tuân thủ thuế, đối soát hóa đơn điện tử và chuẩn K-Anonymity'` | Thuật ngữ "Chuẩn K-Anonymity" xa lạ; ngoài ra báo cáo K-Anonymity thuộc quyền Cổng Thuế (trả về 403 trên Cổng HKD). | Đổi thành "Bảo vệ thông tin cá nhân ẩn danh theo quy định pháp luật". Báo cáo K-Anonymity chi tiết được quản lý tại Cổng Thuế. |

### 3.2. Rà soát Số liệu Giả lập, Mock ngầm & Xóa bỏ Xung đột Định danh Profile
Khảo sát hiện trạng đã xác định các điểm dữ liệu cần chuẩn hóa:
1. **Xóa bỏ Xung đột Định danh Hộ kinh doanh (Profile Inconsistency)**:
   - Hiện trạng: `PassportPage.tsx:529` gán cứng "Tạp Hóa Minh Anh", trong khi `S1aPage.tsx:276` gán cứng "Cà Phê Xanh".
   - Giải pháp: Xóa bỏ chuỗi ký tự gán cứng; tích hợp đồng nhất vào `AuthProfileContext` lấy dữ liệu chuẩn từ API `/api/v1/auth/me`.
2. **Loại bỏ Hoàn toàn Công thức Giả lập `Math.round(rev / 30)`**:
   - Hiện trạng: Hàm `selectMerchantDashboard` cũ chia bình quân doanh thu tháng cho 30 để tạo "tiền hôm nay", chưa phản ánh chính xác dòng tiền thực tế.
   - Giải pháp: Cập nhật hàm tính toán trực tiếp từ mảng giao dịch thực `todayTransactions` (xem chi tiết Mục 4.5).
3. **Loại bỏ Hardcode Fallback Chi phí sinh hoạt & Mạch ngắt**:
   - Hiện trạng: Gán cứng chi phí sinh hoạt `5_500_000 đ` tại `PassportPage.tsx:295` và chặn trần vay `300.000.000 đ` tại `ExecutiveUnderwritingMemo.tsx:80`.
   - Giải pháp: Sử dụng trực tiếp giá trị do backend tính toán theo 4 vùng kinh tế thông qua API `/passport/repayment-estimate`.
4. **Xóa bỏ Mảng Mock Email Ngân hàng & Thuế Phía Client**:
   - Hiện trạng: `ConsentPage.tsx:48-53` chứa mảng `PARTNERS_FALLBACK` với các email giả lập.
   - Giải pháp: Kết nối trực tiếp vào API đối tác thật `/api/v1/consent/partners`.
5. **Khắc Phục Tính Năng Tích Chọn Sẵn (Pre-ticked Box) Theo Luật 91/2025/QH15**:
   - Hiện trạng: `ConsentPage.tsx:55-58` gán sẵn `DEFAULT_FIELDS: { passport: true, health_score: true, tax_compliance: true, cashflow: true }`.
   - Căn cứ pháp lý: Điều 8 và Điều 12 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 quy định sự đồng thuận của chủ thể dữ liệu phải dựa trên hành vi tích chọn chủ động (Active Opt-in). Tính năng tích chọn sẵn không bảo đảm tính tự nguyện theo quy định.
   - Giải pháp: Chuyển toàn bộ giá trị trong `DEFAULT_FIELDS` thành `false`. Người dùng chủ động tích chọn từng trường dữ liệu cần chia sẻ.

### 3.3. Kiểm toán Sai lệch Văn bản Pháp lý đối chiếu Kim chỉ nam SSOT 2026
1. **Dẫn chiếu văn bản đã hết hiệu lực**: `S1aPage.tsx:346` viện dẫn Thông tư 88/2021/TT-BTC. Đã chuẩn hóa: Xóa bỏ Thông tư 88, chỉ viện dẫn **Thông tư số 152/2025/TT-BTC** của Bộ Tài chính.
2. **Thông tin chưa chính xác về cơ chế xác thực**: `PassportPage.tsx:1175` và `CrossReferenceMatrix.tsx:173` ghi RSA-4096 trong khi backend triển khai chuẩn băm SHA-256 (FIPS 180-4) và Merkle Tree RFC 6962. Đã chuẩn hóa: Sửa thành **"Mã băm toàn vẹn SHA-256 (FIPS 180-4) & Cây Merkle RFC 6962"**.
3. **Bổ sung văn bản luật mới**: `AuditTrailModal.tsx:506` chỉ viện dẫn Nghị định 13/2023. Đã bổ sung: **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** và **Nghị định số 356/2025/NĐ-CP**.

### 3.4. Đánh giá Responsive, Công thái học Ngón cái (Thumb Zone) & Chế độ Ngoài Trời
1. **Kích thước Nút bấm Theo Tiêu Chuẩn Tiếp Cận WCAG**:
   - File `frontend/src/index.css:251` đang áp dụng chiều cao cố định `38px` cho các nút bấm (`.btn-primary, .btn-secondary, .btn-ghost`), thấp hơn khuyến nghị WCAG 2.5.5 Target Size ($\ge 44 \times 44$px).
   - Đã chuẩn hóa: Nâng chiều cao vùng chạm của nút bấm lên **tối thiểu 48px** (`min-height: 48px; min-width: 48px; padding: 12px 20px`).
2. **Quy Chuẩn Bố Cục 1 Cột Trên Thiết Bị Di Động**:
   - Khi người dùng bật chế độ phóng to chữ (Font Scaling 125%–140%), bố cục 2 cột (`grid-cols-2`) tại `PassportPage:546` có nguy cơ làm tràn dòng số liệu tiền tệ.
   - Đã chuẩn hóa: Áp dụng bố cục 1 cột cuộn dọc (`grid-cols-1 space-y-4`) trên màn hình di động ($< 640$px) để đảm bảo các con số hiển thị đầy đủ, rõ ràng.
3. **Tối Ưu Độ Tương Phản Trong Môi Trường Ánh Sáng Mạnh**:
   - Các gam màu nền nhạt có thể bị giảm độ nhận diện dưới ánh sáng mặt trời mạnh.
   - Đã chuẩn hóa: Bổ sung tùy chọn độ tương phản cao với chữ đậm trên nền sáng rõ nét và huy hiệu trạng thái màu đậm nguyên khối:
     + Trạng thái An Toàn: Nền xanh đậm `#064E3B`, chữ trắng `#FFFFFF` (Tỷ lệ tương phản 9.7:1).
     + Trạng thái Cảnh Báo: Nền hổ phách sẫm `#78350F`, chữ trắng `#FFFFFF` (Tỷ lệ tương phản 8.9:1).
4. **Thanh Điều Hướng Đáy (Bottom Navigation Bar) Cho Thao Tác Một Tay**:
   - Đặt các nút điều hướng chính vào vùng thuận tiện của ngón cái thay vì đỉnh màn hình.
   - Cố định thanh điều hướng 4 mục tại đáy màn hình điện thoại (`h-16`, an toàn `pb-[env(safe-area-inset-bottom)]`):
     `[ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ thuế ]   [ 📋 Giao dịch ]`

---

## 4. THIẾT KẾ KIẾN TRÚC CHẾ ĐỘ KÉP TINH GỌN (DUAL-MODE ARCHITECTURE)

### 4.1. Triết lý Phân tách Lớp Hiển thị (Presentation-Layer Mode Partitioning)
Đối soát hệ thống API (`backend/app/routers.py`) xác nhận: Backend đã cung cấp cả dữ liệu tóm lược lẫn dữ liệu kiểm toán chuyên sâu. Do đó, giải pháp kiến trúc của đề án là phân tách ở tầng hiển thị (Presentation Layer) với các nguyên tắc:
- **Bảo toàn hợp đồng API backend**: Giữ nguyên các endpoint `/api/v1/...`, phương thức HTTP và cấu trúc JSON response hiện hữu (Zero Breaking Changes).
- **Phân định phạm vi phân hệ**: Các endpoint thẩm định chuyên sâu tiếp tục phục vụ các phân hệ phù hợp (Cổng Ngân Hàng, Cổng Thuế).
- **Tối ưu tải trang phía client**: Ở Chế độ Bình Dân, giao diện chỉ gọi các API cần thiết cho việc hiển thị số liệu kinh doanh hàng ngày, tránh các yêu cầu tính toán nặng không cần thiết khi mở ứng dụng.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   DualModeContext (React State)                        │
│   state: mode ('merchant' | 'pro')                                     │
│   persistence: localStorage.getItem('believeledger_hkd_view_mode')     │
│   session_timeout: 30 phút tự động quay về 'merchant'                  │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
                    ▼                                ▼
┌────────────────────────────────┐  ┌──────────────────────────────────┐
│         Merchant Mode          │  │             Pro Mode             │
│    (Chế độ Bình Dân - Mặc định)│  │   (Chế độ Chuyên Gia - Kế toán)  │
├────────────────────────────────┤  ├──────────────────────────────────┤
│ • Tiền thực về hôm nay (SSE)   │  │ • Chi tiết băm SHA-256 / Merkle  │
│ • Chế độ ẩn số liệu bảo mật 👁️ │  │ • 4 tầng quy tắc đối soát tam    │
│ • Hạn mức vay qua 4 Chips 48px │  │   giác (AuditTrailModal:838)     │
│ • Sổ kế toán (TT 152/2025)     │  │ • Bóc tách FCFDS & Haircut mùa vụ│
│ • Cảnh báo ngưỡng 1 tỷ NĐ 141  │  │ • Phân tích Boxplot TSR & Benford│
│ • Không gọi API nặng ngầm      │  │ • (Loại bỏ K-Anonymity table:    │
│ • Giao diện tối ưu tải nhanh   │  │    chuyển giao sang Cổng Thuế)   │
└───────────────────┬────────────┘  └──────────────────┬───────────────┘
                    │                                  │
                    └─────────────────┬────────────────┘
                                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   ViewModel Selector Layer (Pure TS)                   │
│   selectMerchantDashboard(health, repayment, s1a, todayTransactions)   │
│   selectMerchantPassport(passport, repayment)                          │
│   selectMerchantTaxStatus(s1aReport, s2aReport)                        │
└─────────────────────────────────────┬──────────────────────────────────┘
                                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     API Client (frontend/src/api/client.ts)            │
│   GET /analytics/health            GET /passport/repayment-estimate    │
│   GET /s1a/export                  GET /events/transactions (SSE)      │
│   (BẢO TOÀN NGUYÊN VẸN CẤU TRÚC ENDPOINT VÀ PHƯƠNG THỨC GỌI API)       │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.2. Đặc tả Chế độ Bình Dân (Merchant Mode - Mặc định) & Chế Độ Ẩn Số Liệu Bảo Mật
Chế độ Bình Dân là giao diện mặc định cho hộ kinh doanh:
1. **Ba Khối Thông Tin Cốt Lõi**:
   - **Khối 1: Tiền thực nhận hôm nay**: Hiển thị số tiền từ các giao dịch thành công trong ngày (`todayTransactions`), phân loại VietQR và tiền mặt.
   - **Khối 2: Hạn mức vay kinh doanh an toàn**: Hiển thị con số tiền vay ước tính và số tiền trả góp hàng tháng dự kiến (cả gốc và lãi).
   - **Khối 3: Tình trạng sổ sách kế toán thuế**: Thông tin trạng thái sổ sách theo Thông tư 152/2025/TT-BTC, hiển thị tiến trình so với ngưỡng 1 tỷ đồng theo Nghị định 141/2026/NĐ-CP.
2. **Chế Độ Ẩn Số Liệu Bảo Mật (Privacy Display Mode)**:
   - Khi kích hoạt nút biểu tượng con mắt `[👁️]`: Toàn bộ các con số tiền tệ trên các màn hình chuyển sang ký tự ẩn `•••••••• đ` nhằm đảm bảo quyền riêng tư tại quầy.
   - Lưu trạng thái vào `localStorage` (`STORAGE_KEY_PRIVACY = 'believeledger_privacy_shield'`).
   - Hỗ trợ thao tác chạm giữ 0.5 giây (Long-press Peek) để xem tạm thời một con số cụ thể và tự động ẩn lại khi buông tay.
3. **Cơ chế Tải Theo Nhu Cầu (Lazy Loading)**:
   - Không thực hiện gọi các API phân tích chuyên sâu khi ở Chế độ Bình Dân, giúp tiết kiệm tài nguyên mạng và tăng tốc độ phản hồi giao diện.

### 4.3. Đặc tả Chế độ Chuyên Gia (Pro Mode) & Cơ chế Tự Động Hết Hạn Phiên (Session Timeout 30 Phút)
Chế độ Chuyên Gia phục vụ khi có sự hỗ trợ của kế toán dịch vụ hoặc khi chủ hộ muốn kiểm tra đối chiếu chi tiết:
1. **Hiển Thị Dữ Liệu Kiểm Toán Chi Tiết**:
   - **Chi tiết Quy tắc Đối soát Tam giác**: Hiển thị danh sách các quy tắc đối soát đã chạy tại `AuditTrailModal.tsx:838` và ma trận dòng tiền 3 nguồn tại `CrossReferenceMatrix.tsx:63`.
   - **Bóc tách FCFDS & Đệm mùa vụ**: Hiển thị công thức $FCFDS = \max(0, NCF - LivingAllowance_{Vùng})$, hệ số đệm mùa vụ 15%-40% và hệ số bao phủ nợ DSCR qua các kịch bản stress-test.
   - **Cây Merkle RFC 6962 & Mã băm SHA-256**: Hiển thị cấu trúc cây băm dữ liệu với tiền tố lá `0x00` và tiền tố nút `0x01` phục vụ kiểm tra tính toàn vẹn.
   - **Phân định dữ liệu K-Anonymity**: Báo cáo ẩn danh K-Anonymity yêu cầu quyền Tax/Admin đã được chuyển sang Cổng Thuế, không nằm trong giao diện Cổng HKD.
2. **Cơ chế Tự động Hết hạn Phiên sau 30 Phút (Session Timeout)**:
   - Nhằm bảo đảm giao diện luôn ở trạng thái thuận tiện nhất cho việc bán hàng thường nhật, hệ thống tích hợp bộ đếm thời gian: Sau 30 phút không có thao tác trong Chế độ Chuyên Gia, giao diện tự động quay về Chế độ Bình Dân.

### 4.4. Mã nguồn Kỹ thuật: `DualModeContext.tsx` với Session Timeout & Đồng bộ Đa Tab

```typescript
// frontend/src/contexts/DualModeContext.tsx
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

export type ViewMode = 'merchant' | 'pro';

interface DualModeContextType {
  mode: ViewMode;
  isPro: boolean;
  isMerchant: boolean;
  setMode: (mode: ViewMode) => void;
  toggleMode: () => void;
  isPrivacyMasked: boolean;
  togglePrivacyMask: () => void;
}

const STORAGE_KEY_MODE = 'believeledger_hkd_view_mode';
const STORAGE_KEY_TIMESTAMP = 'believeledger_hkd_pro_timestamp';
const STORAGE_KEY_PRIVACY = 'believeledger_privacy_shield';
const PRO_TIMEOUT_MS = 30 * 60 * 1000; // 30 phút tự động hoàn nguyên về Merchant Mode

const DualModeContext = createContext<DualModeContextType | undefined>(undefined);

export const DualModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Quản lý trạng thái Chế độ (Bình Dân vs. Chuyên Gia) có bảo vệ Session Timeout
  const [mode, setModeState] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MODE);
      const lastActive = localStorage.getItem(STORAGE_KEY_TIMESTAMP);
      
      // Nếu là Pro mode nhưng đã quá 30 phút -> tự động trả về Merchant mode
      if (saved === 'pro' && lastActive) {
        if (Date.now() - parseInt(lastActive, 10) > PRO_TIMEOUT_MS) {
          localStorage.setItem(STORAGE_KEY_MODE, 'merchant');
          localStorage.removeItem(STORAGE_KEY_TIMESTAMP);
          return 'merchant';
        }
      }
      return (saved === 'pro' || saved === 'merchant') ? saved : 'merchant';
    } catch {
      return 'merchant';
    }
  });

  // 2. Quản lý trạng thái Khiên Riêng Tư Toàn Cục (Global Privacy Shield)
  const [isPrivacyMasked, setIsPrivacyMasked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PRIVACY) === 'true';
    } catch {
      return false;
    }
  });

  const setMode = useCallback((newMode: ViewMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(STORAGE_KEY_MODE, newMode);
      if (newMode === 'pro') {
        localStorage.setItem(STORAGE_KEY_TIMESTAMP, Date.now().toString());
      } else {
        localStorage.removeItem(STORAGE_KEY_TIMESTAMP);
      }
    } catch {
      // Ignored private mode restriction
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === 'merchant' ? 'pro' : 'merchant');
  }, [mode, setMode]);

  const togglePrivacyMask = useCallback(() => {
    setIsPrivacyMasked((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY_PRIVACY, next ? 'true' : 'false');
      } catch {
        // Ignored
      }
      return next;
    });
  }, []);

  // Lắng nghe sự kiện Storage để đồng bộ trạng thái giữa nhiều Tab trình duyệt
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_MODE && (e.newValue === 'merchant' || e.newValue === 'pro')) {
        setModeState(e.newValue);
      }
      if (e.key === STORAGE_KEY_PRIVACY) {
        setIsPrivacyMasked(e.newValue === 'true');
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const value = useMemo(() => ({
    mode,
    isPro: mode === 'pro',
    isMerchant: mode === 'merchant',
    setMode,
    toggleMode,
    isPrivacyMasked,
    togglePrivacyMask,
  }), [mode, setMode, toggleMode, isPrivacyMasked, togglePrivacyMask]);

  return (
    <DualModeContext.Provider value={value}>
      {children}
    </DualModeContext.Provider>
  );
};

export const useDualMode = (): DualModeContextType => {
  const context = useContext(DualModeContext);
  if (!context) {
    throw new Error('useDualMode must be used within a DualModeProvider');
  }
  return context;
};
```

#### B. Component Nút Gạt Toggle Chế độ trên Navbar (`frontend/src/components/DualModeToggle.tsx`):
```tsx
import React from 'react';
import { useDualMode } from '../contexts/DualModeContext';
import { Store, ShieldCheck, Eye, EyeOff } from 'lucide-react';

export const DualModeToggle: React.FC = () => {
  const { mode, isPro, toggleMode, isPrivacyMasked, togglePrivacyMask } = useDualMode();

  return (
    <div className="flex items-center gap-2">
      {/* Nút bật/tắt Khiên Riêng Tư Toàn Cục (Global Privacy Shield) */}
      <button
        type="button"
        onClick={togglePrivacyMask}
        className={`p-2 rounded-full border transition-all duration-200 ${
          isPrivacyMasked
            ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-300'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 hover:text-slate-900'
        }`}
        title={isPrivacyMasked ? "Đang che toàn bộ số tiền (Bấm để hiện)" : "Bấm để che toàn bộ số tiền tại quầy"}
      >
        {isPrivacyMasked ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>

      {/* Nút gạt chuyển Chế độ Bình Dân / Chuyên Gia */}
      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-full border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => mode !== 'merchant' && toggleMode()}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 min-h-[36px] ${
            !isPro
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Chế độ trực quan dành cho Chủ hộ kinh doanh"
        >
          <Store size={14} />
          <span>Bình Dân</span>
        </button>

        <button
          type="button"
          onClick={() => mode !== 'pro' && toggleMode()}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 min-h-[36px] ${
            isPro
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Chế độ chi tiết dành cho Kế toán dịch vụ & Đối soát chuyên sâu (Tự động tắt sau 30 phút)"
        >
          <ShieldCheck size={14} />
          <span>Chuyên Gia</span>
        </button>
      </div>
    </div>
  );
};
```

### 4.5. Lớp Chuyển đổi Dữ liệu `merchantSelectors.ts`: Thay Thế `rev / 30`, Tính Doanh Thu Thực từ `todayTransactions` & Giám Sát Ngưỡng 1 Tỷ (NĐ 141/2026)

Mã nguồn chuẩn hóa tại `frontend/src/utils/merchantSelectors.ts` thay thế công thức ước lượng bình quân bằng việc tính toán trực tiếp từ các bản ghi giao dịch trong ngày và giám sát ngưỡng doanh thu 1 tỷ đồng theo Nghị định 141/2026/NĐ-CP:

```typescript
// frontend/src/utils/merchantSelectors.ts

export interface TodayTransactionItem {
  id?: string | number;
  amount: number;
  transaction_date: string;
  source: string; // 'vietqr' | 'cash' | 'pos' | 'bank_transfer'
  category?: string; // 'revenue' | 'expense' | 'personal_transfer'
  description?: string;
}

export interface MerchantDashboardViewModel {
  todayInflowDisplay: string;
  todayInflowCount: number;
  todayVietQRInflowDisplay: string;
  todayCashInflowDisplay: string;
  monthlyRevenueDisplay: string;
  netCashFlowDisplay: string;
  isPositiveNetCash: boolean;
  safeCreditLimitDisplay: string;
  monthlyInstallmentDisplay: string;
  borrowingStatusNote: string;
  circuitBreakerActive: boolean;
  taxSafetyStatus: {
    badge: 'safe' | 'near_threshold' | 'taxable';
    title: string;
    description: string;
    thresholdProgressPct: number;
    annualRevenueVND: number;
    requiresCashRegisterInvoice: boolean;
    requiresIndustryGroupSelection: boolean;
  };
}

export function selectMerchantDashboard(
  healthData: any,
  repaymentData: any,
  s1aData: any,
  todayTransactions: TodayTransactionItem[] = []
): MerchantDashboardViewModel {
  // 1. DÒNG TIỀN THỰC VÀO HÔM NAY: TÍNH TOÁN TRỰC TIẾP TỪ GIAO DỊCH THẬT TRONG NGÀY
  // Loại trừ các khoản chuyển tiền cá nhân nội bộ (category === 'personal_transfer')
  const realTodayRevenueTx = (todayTransactions || []).filter(
    (t) => t.amount > 0 && t.category !== 'personal_transfer'
  );
  
  const todayInflow = realTodayRevenueTx.reduce((sum, t) => sum + t.amount, 0);
  const todayInflowCount = realTodayRevenueTx.length;
  
  const todayVietQR = realTodayRevenueTx
    .filter((t) => t.source === 'vietqr' || t.source === 'bank_transfer')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const todayCash = realTodayRevenueTx
    .filter((t) => t.source === 'cash' || t.source === 'pos')
    .reduce((sum, t) => sum + t.amount, 0);

  // 2. DOANH THU & HẠN MỨC VAY TỪ BACKEND
  const rev = healthData?.total_revenue ?? repaymentData?.based_on_revenue ?? 0;
  const net = healthData?.net_cash_flow ?? 0;
  const limit = repaymentData?.safe_credit_limit_12m ?? repaymentData?.safe_credit_limit ?? 0;
  const installment = repaymentData?.monthly_repayment_capacity ?? 0;
  const isTriggered = Boolean(repaymentData?.circuit_breaker_triggered);

  // 3. GIÁM SÁT DOANH THU CẢ NĂM SO VỚI NGƯỠNG 1 TỶ ĐỒNG (NGHỊ ĐỊNH 141/2026/NĐ-CP)
  const THRESHOLD_1B = 1_000_000_000;
  const THRESHOLD_800M = 800_000_000; // Ngưỡng cảnh báo sớm 80%
  
  // Ưu tiên lấy doanh thu lũy kế cả năm (365 ngày) từ S1a/Backend, tránh dùng doanh thu kỳ 30 ngày
  const annualRev = s1aData?.annual_revenue ?? s1aData?.cumulative_revenue ?? (rev > 0 ? rev : 0);
  const progressPct = Math.min(Math.round((annualRev / THRESHOLD_1B) * 100), 100);

  let taxBadge: 'safe' | 'near_threshold' | 'taxable' = 'safe';
  let taxTitle = 'Sổ sách Thuế: TRONG HẠN MỨC MIỄN THUẾ';
  let taxDesc = 'Doanh thu trong ngưỡng miễn thuế (< 1 tỷ đồng/năm) theo Nghị định 141/2026/NĐ-CP.';
  let requiresCashRegister = false;
  let requiresIndustryGroup = false;

  if (annualRev >= THRESHOLD_1B) {
    taxBadge = 'taxable';
    taxTitle = 'Doanh thu vượt ngưỡng 1 tỷ đồng/năm';
    taxDesc = 'Thuộc diện bắt buộc sử dụng HĐĐT khởi tạo từ máy tính tiền và lập sổ S2a-HKD nộp thuế theo % doanh thu (NĐ 141/2026 & TT 152/2025).';
    requiresCashRegister = true;
    requiresIndustryGroup = true;
  } else if (annualRev >= THRESHOLD_800M) {
    taxBadge = 'near_threshold';
    taxTitle = 'Cảnh báo: Doanh thu đạt 80% ngưỡng miễn thuế';
    taxDesc = 'Doanh thu tiến gần mốc 1 tỷ đồng. Cơ sở cần lưu ý lộ trình kết nối HĐĐT khởi tạo từ máy tính tiền theo quy định.';
    requiresCashRegister = true;
  }

  return {
    todayInflowDisplay: todayInflow > 0 
      ? `${Math.round(todayInflow).toLocaleString('vi-VN')} đ` 
      : '0 đ (Chưa phát sinh giao dịch)',
    todayInflowCount,
    todayVietQRInflowDisplay: `${Math.round(todayVietQR).toLocaleString('vi-VN')} đ`,
    todayCashInflowDisplay: `${Math.round(todayCash).toLocaleString('vi-VN')} đ`,
    monthlyRevenueDisplay: `${Math.round(annualRev).toLocaleString('vi-VN')} đ`,
    netCashFlowDisplay: `${net >= 0 ? '+' : ''}${Math.round(net).toLocaleString('vi-VN')} đ`,
    isPositiveNetCash: net >= 0,
    safeCreditLimitDisplay: limit > 0 ? `${Math.round(limit).toLocaleString('vi-VN')} đ` : 'Tạm dừng đề xuất',
    monthlyInstallmentDisplay: installment > 0 ? `${Math.round(installment).toLocaleString('vi-VN')} đ/tháng` : '0 đ',
    borrowingStatusNote: isTriggered
      ? 'Dòng tiền chi phí cao hơn thu về trong kỳ. Hệ thống kích hoạt chốt an toàn, tạm dừng gợi ý gói vay.'
      : 'Dòng tiền kinh doanh ổn định, đủ điều kiện kết nối thẩm định hạn mức vay.',
    circuitBreakerActive: isTriggered,
    taxSafetyStatus: {
      badge: taxBadge,
      title: taxTitle,
      description: taxDesc,
      thresholdProgressPct: progressPct,
      annualRevenueVND: annualRev,
      requiresCashRegisterInvoice: requiresCashRegister,
      requiresIndustryGroupSelection: requiresIndustryGroup,
    },
  };
}
```

### 4.6. Đặc Tả Mô-đun Gợi Ý Gói Vay Thông Minh (Smart Loan Matching)

Mô-đun **Gợi Ý Gói Vay Thông Minh (Smart Loan Matching)** được tích hợp vào màn hình Vốn Vay Nhập Hàng (`PassportPage` — Route: `/passport`), hỗ trợ chuyển hóa hạn mức tính toán thành các phương án tiếp cận nguồn vốn cụ thể, minh bạch điều kiện và gắn liền với khả năng trả nợ thực tế của hộ kinh doanh.

#### 4.6.1. Giải Đáp 3 Nhu Cầu Trọng Tâm Của Tiểu Thương Khi Tiếp Cận Vốn
Khi tiếp cận thông tin hạn mức trên hệ thống, chủ hộ kinh doanh thường quan tâm đến 3 câu hỏi thực tế:
1. **Đơn vị cấp vốn**: Cung cấp thông tin các ngân hàng thương mại và tổ chức tín dụng đối tác đang có gói tài trợ phù hợp với hộ kinh doanh (Vietcombank, MBBank, Techcombank, VPBank...).
2. **Lãi suất và chi phí**: Minh bạch mức lãi suất tham khảo (%/năm và quy đổi theo tháng), nêu rõ các điều kiện đi kèm và cơ chế điều chỉnh sau thời gian ưu đãi.
3. **Mức trả góp định kỳ**: Tính toán cụ thể số tiền trả góp hàng tháng (cả gốc và lãi) tương ứng với kỳ hạn lựa chọn, đặt trong tương quan với dòng tiền thặng dư thực tế để đánh giá mức độ phù hợp.

#### 4.6.2. Phân Loại 2 Dòng Sản Phẩm Vay Vốn Phổ Biến Năm 2026
Mô-đun đối chuẩn với các sản phẩm tín dụng đang triển khai trên thị trường giữa các nền tảng công nghệ quản lý bán hàng và các ngân hàng thương mại:

| Tiêu chí So sánh | Dòng 1: Gói Vay Tín Chấp theo Dòng Tiền Số | Dòng 2: Gói Vay Kinh Doanh Ưu Đãi có TSBĐ |
| :--- | :--- | :--- |
| **Bản chất sản phẩm** | **Vay tín chấp không cần tài sản bảo đảm (Unsecured Cash-flow Loan)** dựa trên dữ liệu dòng tiền giao dịch BelieveLedger. | **Vay thế chấp ưu đãi lãi suất (Secured Business Expansion Loan)** dành cho hộ có nhu cầu mở rộng quy mô. |
| **Mô hình đối tác thực tế** | • **KiotViet x MBBank / KBank** (Gói vay dựa trên doanh thu thanh toán POS/VietQR)<br>• **MISA Lending x Techcombank / MSB** (Cấp hạn mức qua phần mềm bán hàng) | • **Vietcombank** (Gói SME & HKD, lãi suất ưu đãi từ 4.6%/năm)<br>• **VPBank** (Gói kinh doanh có TSBĐ từ 4.99%/năm)<br>• **BIDV / Agribank** (Tín dụng đầu tư cơ sở vật chất) |
| **Yêu cầu Tài sản bảo đảm** | ❌ **Không yêu cầu thế chấp bất động sản**. Thẩm định dựa trên lịch sử dòng tiền đã qua xác thực toàn vẹn. | 🏠 **Bắt buộc có tài sản bảo đảm** (Bất động sản, Giấy chứng nhận quyền sử dụng đất hoặc tài sản tương đương). |
| **Lãi suất tham khảo** | **12.0% – 18.0%/năm** (Tương đương khoảng **1.0% – 1.5%/tháng** tính trên dư nợ giảm dần). | **4.6% – 6.5%/năm** trong thời gian ưu đãi ban đầu; sau ưu đãi theo lãi suất cơ sở cộng biên độ. |
| **Hạn mức đề xuất** | Từ **30 triệu đến 300 triệu đồng** (Phù hợp nhu cầu vốn lưu động, nhập hàng định kỳ). | Từ **200 triệu đến 3 tỷ đồng** (Phù hợp đầu tư thêm điểm bán, nâng cấp trang thiết bị). |
| **Thời gian xử lý** | Quy trình tiếp nhận hồ sơ trực tuyến qua Open API (Thông tư 64/2024/TT-NHNN). | Phê duyệt từ **3 – 5 ngày làm việc** (Bao gồm thẩm định thực tế và công chứng thế chấp). |

#### 4.6.3. Động Cơ Tính Trả Góp An Toàn FCFDS (Safe Repayment Matching Engine)
Hệ thống sử dụng chỉ báo dòng tiền tự do phục vụ nghĩa vụ nợ FCFDS (*Free Cash Flow for Debt Service*) để đánh giá tỷ lệ trả góp tương ứng với quy mô doanh thu:

$$\text{Tỷ lệ Áp lực Trả nợ} = \frac{\text{Số tiền trả góp hàng tháng (Gốc + Lãi)}}{\text{Dòng tiền thặng dư sau chi phí sinh hoạt (FCFDS)}} \times 100\%$$

- **Nhãn `[🟢 An Toàn]` (Tỷ lệ $< 30\%$)**: Số tiền trả góp hàng tháng chiếm **dưới 30%** dòng tiền thặng dư. Thông điệp hiển thị: *"Mức trả góp phù hợp với dòng tiền hiện tại của cơ sở kinh doanh."*
- **Nhãn `[🟡 Vừa Sức / Cân Nhắc]` (Tỷ lệ từ $30\% - 50\%$)**: Số tiền trả góp chiếm từ **30% đến 50%** dòng tiền thặng dư. Thông điệp hiển thị: *"Mức trả góp vừa sức; cơ sở cần duy trì doanh thu ổn định để bảo đảm kế hoạch tài chính."*
- **Nhãn `[⚠️ Áp Lực Trả Nợ Cao]` (Tỷ lệ $> 50\%$)**: Số tiền trả góp chiếm **trên 50%** dòng tiền thặng dư. Thông điệp cảnh báo: *"Khoản trả góp chiếm tỷ trọng lớn trong dòng tiền thặng dư. Nên cân nhắc giảm số tiền vay hoặc kéo dài kỳ hạn để giảm áp lực trả nợ."*

#### 4.6.4. Thông Cáo Pháp Lý Về Bản Chất Dịch Vụ Theo Luật Các TCTD Số 32/2024/QH15
Để bảo đảm tính tuân thủ pháp lý và làm rõ chức năng của nền tảng công nghệ kết nối, các thẻ thông tin và màn hình gợi ý Smart Loan Matching hiển thị thông cáo pháp lý:

> **THÔNG CÁO PHÁP LÝ (LEGAL DISCLAIMER):**  
> *"BelieveLedger là nền tảng công nghệ đối soát và kết nối dữ liệu, không phải là Tổ chức tín dụng (Căn cứ Luật Các TCTD số 32/2024/QH15). Quyết định cấp tín dụng và giải ngân thuộc thẩm quyền độc lập của các Ngân hàng đối tác trên cơ sở ủy quyền chia sẻ dữ liệu tự nguyện từ người dùng (Explicit Opt-in Consent theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15). BelieveLedger không thu phí trung gian tài chính từ người sử dụng."*

#### 4.6.5. Luồng Tương Tác: Lựa Chọn Gói Vay Và Chuyển Tiếp Hồ Sơ
1. Người dùng chọn số tiền cần vay (ví dụ: `[● 100 Triệu]`) và kỳ hạn dự kiến (ví dụ: `12 tháng`).
2. Danh sách Smart Loan Matching cập nhật số tiền trả góp hàng tháng và hiển thị nhãn an toàn tương ứng của các gói tín dụng đối tác.
3. Khi người dùng xác nhận gói phù hợp $\rightarrow$ Nhấn nút **`[ CHỌN GÓI NÀY & NỘP HỒ SƠ ]` (Chiều cao chuẩn 48px)**.
4. Hệ thống chuyển tiếp sang Màn hình Ủy quyền Chia sẻ Dữ liệu (`/consent`) với thông tin đối tác được chọn sẵn; người dùng chủ động tích chọn các trường dữ liệu đồng ý chia sẻ trước khi xác nhận gửi hồ sơ.

---

### 4.7. Kiến Trúc Shell-Intact Progressive Loading: Triệt Tiêu Flash of Empty State (FOES) Trên Toàn Bộ 12 Trang Cổng HKD

#### 4.7.1. Định Nghĩa & Tác Hại Của Hiện Tượng Flash of Empty State (FOES)
Trong các ứng dụng Single-Page Application (SPA) truyền thống, khi component chuyển trạng thái `isLoading = true`, lập trình viên thường hiển thị một màn hình trắng trơn kèm biểu tượng con quay xoay tròn (Full-page Spinner). Hành vi này gây ra hiện tượng **Flash of Empty State (FOES)**:
1. **Phá vỡ tính liên tục nhận thức (Cognitive Disruption)**: Toàn bộ cấu trúc thanh điều hướng, tiêu đề trang và các nút bấm biến mất đột ngột rồi xuất hiện trở lại, gây giật mắt và khiến người dùng tưởng hệ thống bị sự cố (crash).
2. **Gây chuyển dịch bố cục tích lũy (Cumulative Layout Shift - CLS)**: Trình duyệt phải tính toán lại toàn bộ cây DOM (reflow/repaint), làm sụt giảm chỉ số Web Vitals.
3. **Mất quyền kiểm soát giao diện**: Người dùng bị tước mất khả năng chuyển tab hoặc đổi chế độ hiển thị trong suốt thời gian chờ phản hồi mạng.

#### 4.7.2. Nguyên Tắc Thiết Kế Shell-Intact Progressive Loading
BelieveLedger thiết lập tiêu chuẩn **Shell-Intact Progressive Loading** bắt buộc áp dụng đồng bộ trên toàn bộ **12 trang** thuộc Cổng Hộ Kinh Doanh:
- **Nguyên tắc "Giữ Vững Khung Vỏ" (Shell Invariant)**: Tiêu đề trang (`PageHeader`), đường dẫn định vị (Breadcrumbs), nút gạt chế độ (`DualModeToggle`), thanh điều hướng danh mục (`Segmented Tabs`) và chân trang (`Bottom Navigation`) **tuyệt đối không bị gỡ bỏ khỏi DOM** khi đang tải dữ liệu.
- **Tải tịnh tiến từng phần (Progressive Content Hydration)**: Thay vì che toàn bộ màn hình, hệ thống dựng sẵn các khối khung xương (Skeleton Cards) với kích thước chiều cao và tỷ lệ khung hình khớp 100% với dữ liệu thực tế, tích hợp hiệu ứng ánh quang mờ (shimmer pulse animation).
- **Trạng thái làm mới ngầm (Stale-While-Revalidate)**: Khi làm mới dữ liệu (refresh), số liệu cũ vẫn hiển thị bình thường kèm một huy hiệu nhỏ *"Đang cập nhật..."*, ngăn chặn hiện tượng nhấp nháy màn hình.

#### 4.7.3. Bảng Ma Trận Triển Khai Shell-Intact Loading Trên 12 Trang Cổng HKD

| STT | Tuyến Đường (Route) | Tên Phân Hệ Màn Hình | Các Thành Phần Shell Được Giữ Nguyên Vẹn | Khối Dữ Liệu Dựng Khung Xương (Skeleton Shimmer) |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `/dashboard` | **Tổng Quan Doanh Thu** | Header, Lời chào, Icon cửa hàng, Nút ẩn số `[👁️]`, DualModeToggle | 4 Thẻ chỉ số Doanh thu / Vốn / Sổ sách, Bảng giao dịch gần nhất |
| **2** | `/passport` | **Hộ Chiếu Tín Dụng** | Header, Huy hiệu xếp hạng tín nhiệm, Nút in PDF, Phím gạt Pro View | Radar Chart container, 5 Trụ cột FHS, Thẻ hạn mức an toàn FCFDS |
| **3** | `/books` | **Quản Lý Sổ Sách Thuế** | Header, Bộ lọc năm/kỳ kế toán, Nút Xuất PDF A4, Nút Xuất Excel | Thanh tiến độ ngưỡng 1 tỷ, Bảng phân bổ doanh thu 4 nhóm ngành |
| **4** | `/transactions`| **Lịch Sử Dòng Tiền** | Header, Ô tìm kiếm từ khóa, Bộ lọc nguồn (VietQR/Tiền mặt/POS) | Danh sách giao dịch dòng tiền, Bảng bóc tách phân loại thu/chi |
| **5** | `/consent` | **Quản Lý Chia Sẻ Dữ Liệu**| Header, KPI Strip 4 thẻ đếm trạng thái, Nút tạo ủy quyền mới | Bảng danh sách đối tác ngân hàng, Chuỗi mã băm SHA-256 đối soát |
| **6** | `/health` | **Sức Khỏe Tài Chính FHS** | Header, Vòng tròn điểm FHS tổng thể, Nút gạt Privacy Shield | 5 Khối phân tích trụ cột (Dòng tiền, Ổn định, Đòn bẩy, Thuế, Lịch sử) |
| **7** | `/forecast` | **Dự Báo Thu Chi** | Header, Thanh chọn khoảng thời gian (30/60/90 ngày), Bộ lọc nguồn | Vùng dao động doanh thu dự kiến (Dải tin cậy 95%), Bảng phân tích xu hướng |
| **8** | `/cross-check` | **Đối Soát Tam Giác** | Header, Bộ lọc trạng thái khớp dữ liệu, Nút kích hoạt đối soát lại | Bảng ma trận 3 chiều (Nhật ký bán — Sao kê ngân hàng — HĐĐT XML) |
| **9** | `/upload` | **Đồng Bộ Dữ Liệu** | Header, Khung thả tệp (Dropzone Canvas), Hướng dẫn định dạng tệp | Bảng tiến trình tải lên và phân tích cú pháp (Parsing Progress Bar) |
| **10**| `/reports` | **Báo Cáo Tổng Hợp** | Header, Danh mục mẫu báo cáo pháp định, Bộ chọn kỳ kế toán | Bảng tóm tắt chỉ tiêu tài chính, Thống kê dòng tiền lũy kế |
| **11**| `/settings` | **Cài Đặt Hệ Thống** | Header, Nhóm cài đặt (Thông báo, Bảo mật, Giao diện), Nút lưu | Form cấu hình ngưỡng cảnh báo và tùy chọn hiển thị công thái học |
| **12**| `/profile` | **Hồ Sơ Hộ Kinh Doanh** | Header, Thẻ định danh chủ hộ, Mã định danh cơ sở kinh doanh | Khối thông tin đăng ký thuế, Ngành nghề đăng ký, Hạn mức tín dụng |

---

### 4.8. Kiến Trúc Triệt Tiêu Dual Scrollbars & Tối Ưu Hóa Cuộn Điều Hướng (`overflow-x: clip` & Wheel/Keyboard Navigation)

#### 4.8.1. Phân Tích Căn Nguyên Kỹ Thuật (Root-Cause Analysis)
Tại các trang xác thực (`/login`, `/register`) và các màn hình có hiệu ứng thị giác hiện đại (Modern Backdrop & Ambient Lighting), giao diện thường xuất hiện lỗi **hai thanh cuộn song song (Dual Scrollbars)**:
- **Hiện tượng tràn hộp do hiệu ứng ánh quang (Ambient Glow Overflow)**: Các phần tử hình tròn trang trí kích thước lớn (`w-[600px] h-[600px]`) áp dụng bộ lọc làm mờ sâu (`blur-3xl`) tràn ra ngoài kích thước viewport ($100	ext{vw} 	imes 100	ext{vh}$). Khi trình duyệt áp dụng `overflow: hidden`, trong một số trường hợp thanh cuộn ngang vẫn bị kích hoạt ngầm, kéo theo thanh cuộn dọc thứ hai của phần tử cha `<html>` / `<body>`.
- **Xung đột cuộn lồng nhau (Nested Scroll Conflict)**: Container phần thân ứng dụng (`<main>` hoặc `<div id="root">`) thiết lập `overflow-y: auto`, trong khi thẻ `<body>` vẫn duy trì thuộc tính cuộn tự do. Khi con trỏ chuột di chuyển giữa các vùng nội dung, trình duyệt chuyển giao quyền cuộn chập chờn giữa 2 thanh cuộn, tạo cảm giác giật khựng và che mất nội dung bên phải màn hình.

#### 4.8.2. Giải Pháp Triệt Tiêu Hai Thanh Cuộn Bằng `overflow-x: clip`
Để giải quyết dứt điểm vấn đề trên mà không gây tác dụng phụ làm hỏng thuộc tính `position: sticky` của thanh điều hướng, BelieveLedger triển khai cấu trúc CSS chuẩn hóa:

1. **Ứng dụng `overflow-x: clip` thay cho `overflow-x: hidden`**:
   Thuộc tính `clip` triệt tiêu hoàn toàn việc tràn khung ngang nhưng không tạo ra một BFC (Block Formatting Context) dạng cuộn mới, bảo toàn tuyệt đối cơ chế bám dính (`sticky`) của Header và Tabs.
   ```css
   /* frontend/src/index.css */
   html, body {
     margin: 0;
     padding: 0;
     overflow-x: clip; /* Triệt tiêu tràn khung ngang mà không làm đứt kết nối sticky */
   }
   
   #root {
     min-height: 100vh;
     overflow-x: clip;
   }
   ```

2. **Đóng gói toàn diện các phần tử đồ họa nền (Background Containment Pattern)**:
   Mọi hiệu ứng ánh sáng nền, lưới chấm (Dot Grid Pattern) và vòng xoay trang trí phải được bọc trong một container duy nhất có thuộc tính cách ly tuyệt đối:
   ```html
   <!-- Khung chứa ánh sáng nền an toàn, không gây tràn viewport -->
   <div className="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
     <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl" />
     <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-3xl" />
   </div>
   ```

3. **Ủy quyền cuộn thông minh trên `<main id="main-content">` (Wheel & Keyboard Scroll Delegation)**:
   Trong `frontend/src/components/Layout.tsx`, khóa cứng thẻ `body` không cuộn tự do và chuyển toàn bộ thẩm quyền cuộn duy nhất vào thẻ `<main>`. Đồng thời, thiết lập bộ lắng nghe sự kiện phím điều hướng (`PageUp`, `PageDown`, `Home`, `End`, `Space`, `ArrowUp`, `ArrowDown`) và con lăn chuột (`wheel`), bảo đảm người dùng sử dụng bàn phím hay chuột ở bất kỳ vị trí nào trên màn hình đều cuộn mượt mà nội dung chính:
   ```typescript
   // frontend/src/components/Layout.tsx
   useEffect(() => {
     const mainEl = document.getElementById('main-content');
     if (!mainEl) return;

     const handleKeyDown = (e: KeyboardEvent) => {
       const active = document.activeElement;
       const isInput = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;
       if (isInput) return; // Không can thiệp khi người dùng đang nhập liệu

       const step = 80;
       const pageStep = window.innerHeight * 0.8;
       switch (e.key) {
         case 'ArrowDown': mainEl.scrollTop += step; break;
         case 'ArrowUp': mainEl.scrollTop -= step; break;
         case 'PageDown':
         case ' ': mainEl.scrollTop += pageStep; e.preventDefault(); break;
         case 'PageUp': mainEl.scrollTop -= pageStep; e.preventDefault(); break;
         case 'Home': mainEl.scrollTop = 0; e.preventDefault(); break;
         case 'End': mainEl.scrollTop = mainEl.scrollHeight; e.preventDefault(); break;
       }
     };

     window.addEventListener('keydown', handleKeyDown, { passive: false });
     return () => window.removeEventListener('keydown', handleKeyDown);
   }, []);
   ```

---

## 5. TỪ ĐIỂN GIAO TIẾP BÌNH DÂN (MICRO-COPY DICTIONARY)

### 5.1. Nguyên Tắc Chuẩn Hóa Thuật Ngữ Giao Diện
1. **Sử dụng ngôn ngữ trực quan, dễ hiểu**: Ưu tiên các từ ngữ quen thuộc với hoạt động kinh doanh thường nhật (*Tiền về, Vốn kinh doanh, Lịch trả góp, Quán an toàn, Khách quen*). Hạn chế tối đa các thuật ngữ viết tắt chuyên môn tiếng Anh (DSCR, FCFDS, ARIMA, TSR, IQR, XAI) trên giao diện người dùng phổ thông.
2. **Thông tin pháp lý rõ ràng**: Trích dẫn đúng quy định hiện hành (*Thông tư 152/2025/TT-BTC, Nghị định 141/2026/NĐ-CP, Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15*).
3. **Minh bạch nghĩa vụ tài chính**: Nêu rõ cấu phần trả góp hàng tháng (*Cả gốc và lãi*), điều kiện lãi suất và tỷ lệ phần trăm tiền trả góp so với dòng tiền thặng dư của cơ sở.
4. **Nhãn thao tác mang tính hướng dẫn**: Nút bấm thể hiện rõ mục đích hành động (*"Tôi xác nhận khoản này"*, *"Xem phương án vay vốn"*, *"Tải sổ kế toán"*).

### 5.2. Bảng Ma trận Chuyển đổi 20 Thuật ngữ Hàn lâm sang Ngôn ngữ Thực tiễn

| STT | Thuật ngữ Kỹ thuật / Tiếng Anh Hiện tại | Thuật ngữ Tiếng Việt Bình dân Thay thế | Ngữ cảnh Xuất hiện trên Giao diện | Giá trị Thực tế đối với Người Làm Kinh Doanh |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **DSCR (Debt Service Coverage Ratio)** | **Khả năng trả nợ an toàn** | Thẻ Vốn vay (`PassportPage`, `StressTestView`) | Nắm bắt nhanh khả năng đáp ứng nghĩa vụ nợ hàng tháng mà không cần tìm hiểu công thức tài chính chuyên môn. |
| **2** | **FCFDS (Free Cash Flow for Debt Service)** | **Tiền lời thực tế sau chi tiêu gia đình** | Bóc tách khả năng trả nợ (`PassportPage:782`) | Phản ánh số tiền thặng dư sau khi trừ chi phí sinh hoạt gia đình theo mức sống từng vùng kinh tế. |
| **3** | **Borrowing Capacity / Lvay** | **Số tiền ngân hàng có thể cho vay** | Thẻ Vay vốn tín chấp (`PassportPage:792`) | Ước tính hạn mức tín dụng tối đa có thể tiếp cận dựa trên dữ liệu dòng tiền đã qua xác thực. |
| **4** | **Installment Amortization Schedule** | **Lịch trả góp cả gốc và lãi mỗi tháng** | Bảng ước tính trả nợ (`PassportPage:797`) | Minh bạch số tiền cần chi trả định kỳ, hỗ trợ chủ hộ chủ động kế hoạch ngân quỹ. |
| **5** | **Seasonal Haircut / Haircut Rate** | **Khoản dự phòng mùa vắng khách** | Thông số an toàn vốn (`PassportPage:788`) | Giải thích lý do tính toán thận trọng hơn đối với các tháng thấp điểm kinh doanh. |
| **6** | **3-Way Triangulation Engine** | **Đối chiếu chéo 3 nguồn dữ liệu** | Khối đối soát thu chi (`CrossReferenceMatrix:63`) | Xác nhận tính nhất quán giữa các nguồn dữ liệu: Nhật ký bán hàng — Giao dịch ngân hàng — Hóa đơn điện tử. |
| **7** | **Merkle Tree RFC 6962 / Merkle Root** | **Dấu niêm phong số chống sửa đổi** | Modal kiểm chứng dòng tiền (`AuditTrailModal:356`) | Xác thực tính toàn vẹn của dữ liệu bán hàng, ngăn chặn việc chỉnh sửa hoặc giả mạo số liệu. |
| **8** | **Zero-Knowledge Selective Disclosure** | **Bảo mật bí mật giá vốn & bạn hàng** | Hướng dẫn bảo mật (`AuditTrailModal:468`) | Bảo vệ thông tin bí mật kinh doanh (nhà cung cấp, giá vốn chi tiết) khi chia sẻ báo cáo cho đối tác tài chính. |
| **9** | **ARIMA Forecast / Predictive Engine** | **Dự kiến doanh thu kỳ tới** | Màn hình Dự báo thu chi (`ForecastPage:265`) | Cung cấp thông tin xu hướng bán hàng kỳ tới dựa trên chuỗi dữ liệu giao dịch lịch sử. |
| **10**| **Confidence Interval (95% CI)** | **Vùng dao động thu chi dự kiến** | Biểu đồ dự báo (`ForecastPage:340, 415`) | Thay thế thuật ngữ thống kê bằng khoảng dao động doanh thu dự kiến (mức thấp nhất và cao nhất có thể đạt được). |
| **11**| **Tukey Boxplot / IQR / Outlier Detection** | **Phát hiện khoản thu chi bất thường** | Bảng đối soát đơn hàng (`CrossReferenceMatrix:186`) | Hỗ trợ nhận diện các giao dịch có giá trị lệch bất thường so với quy mô bán hàng thông thường. |
| **12**| **Benford's Law First-Digit Test** | **Kiểm tra tính tự nhiên của số liệu** | Ma trận đối soát (`CrossReferenceMatrix:271`) | Thay nhãn kỹ thuật "MIỄN TRỪ BENFORD" bằng thông điệp dòng tiền bán lẻ phù hợp quy luật kinh doanh. |
| **13**| **Ticket Size Range (TSR) & Median** | **Giá trị trung bình mỗi đơn hàng** | Phân tích quy mô bán (`CrossReferenceMatrix:204`) | Cho biết mức chi tiêu bình quân của khách hàng trong từng đơn hàng. |
| **14**| **Explainable AI (XAI) & SHAP Attribution** | **Lý do hệ thống cảnh báo khoản tiền này** | Bảng giải trình giao dịch (`ExplainableAIPanel:116`) | Diễn giải cụ thể nguyên nhân hệ thống ghi nhận một giao dịch cần xác nhận lại. |
| **15**| **Human-In-The-Loop (HITL) Approval** | **Tôi xác nhận khoản này** *(Nút bấm)* | Quy trình duyệt giao dịch (`ExplainableAIPanel:281`) | Bảo đảm quyền chủ động xác nhận dữ liệu của người dùng đối với các giao dịch đặc biệt. |
| **16**| **K-Anonymity (K >= 5) & Privacy Layer** | **Bảo vệ thông tin cá nhân ẩn danh** | Trang quản lý chia sẻ (`ConsentPage:107`) | Thể hiện cơ chế bảo vệ dữ liệu cá nhân theo quy định pháp luật (chi tiết kỹ thuật thuộc phạm vi Cổng Thuế). |
| **17**| **Purpose-Specific Opt-in Consent** | **Đồng ý chia sẻ hồ sơ vay vốn** | Luồng ủy quyền dữ liệu (`ConsentPage:128`) | Xác lập sự đồng thuận rõ ràng theo đúng mục đích thẩm định tín dụng theo Luật 91/2025/QH15. |
| **18**| **Instant Revocation Right** | **Dừng chia sẻ dữ liệu ngay lập tức** | Nút thu hồi ủy quyền (`ConsentPage:250`) | Bảo đảm quyền thu hồi ủy quyền chia sẻ dữ liệu bất cứ lúc nào theo quy định pháp luật. |
| **19**| **Tax Compliance Status / S1a-HKD** | **Sổ doanh thu an toàn (Dưới 1 tỷ/năm)** | Thẻ trạng thái thuế (`BooksTaxPage:33`) | Thể hiện tình trạng tuân thủ kế toán theo Thông tư 152/2025/TT-BTC, thuộc diện miễn thuế GTGT & TNCN. |
| **20**| **Accrual Accounting vs. Cash Inflow** | **Tiền thực về tài khoản vs. Khách nợ** | Khối tiền về (`DashboardPage`, `TransactionsPage`) | Phân định rõ giữa tiền thực thu vào tài khoản/quỹ tiền mặt và các khoản công nợ chưa thanh toán. |

---

## 6. BẢN VẼ WIREFRAMES CHI TIẾT & LUỒNG HÀNH ĐỘNG CỐT LÕI <= 3 CHẠM

### 6.1. Bản vẽ Wireframe 5 Màn hình Chế độ Bình Dân (Mobile 1-Column Scroll & Bottom Nav 48px)

#### Màn hình 1: Tổng quan Doanh thu & Thông báo Giao dịch Quầy — Route: `/dashboard`
*Bố cục 1 cột cuộn dọc trên thiết bị di động, biểu ngữ thông báo giao dịch 28px, chế độ ẩn số liệu bảo mật và thanh điều hướng đáy 48px:*

```
┌────────────────────────────────────────────────────────────────────────┐
│ [Logo] BELIEVELEDGER HKD   [🔊 Loa Thông Báo]   [● Bình Dân | Chuyên]  │
│ Cơ sở kinh doanh: (Đồng bộ theo MST)                 [🔔 1] [👁️ Ẩn Số]│
├────────────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🟢 BIỂU NGỮ GIAO DỊCH (Hiển thị 3s khi nhận tiền - Cỡ chữ 28px):   │ │
│ │ [ +35.000 đ | Bàn 3 - VietQR THÀNH CÔNG ]                          │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 💵 DOANH THU THỰC NHẬN HÔM NAY                     [👁️ Đang Hiện]  │ │
│ │                                                                    │ │
│ │   18.500.000 đ                                [30 giao dịch]       │ │
│ │                                                                    │ │
│ │   ├─ Chuyển khoản VietQR: 14.200.000 đ (18 giao dịch)              │ │
│ │   ├─ Tiền mặt tại quầy: 4.300.000 đ (12 giao dịch)                 │ │
│ │   └─ Khoản ghi nợ quầy: 1.200.000 đ (2 khách)                      │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🏦 HẠN MỨC VAY THAM KHẢO (Định mức theo dòng tiền tự do FCFDS)     │ │
│ │                                                                    │ │
│ │   HẠN MỨC ĐỀ XUẤT: 150.000.000 đ                                   │ │
│ │   Ước tính trả góp: 9.150.000 đ/tháng (Gốc và lãi)                 │ │
│ │   Đánh giá FCFDS: Chiếm 18% dòng tiền thặng dư hàng tháng.         │ │
│ │                                                                    │ │
│ │   [ XEM CÁC GÓI VAY PHÙ HỢP (Khu vực chạm 48px) ]                  │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🛡️ QUẢN LÝ SỔ SÁCH KẾ TOÁN THUẾ (Nghị định 141/2026 & TT 152/2025)   │ │
│ │                                                                    │ │
│ │   TRẠNG THÁI: TRONG HẠN MỨC MIỄN THUẾ (Doanh thu < 1 tỷ đồng/năm)  │ │
│ │   Doanh thu lũy kế 2026: 420.000.000 đ / 1.000.000.000 đ          │ │
│ │   Tiến trình ngưỡng thuế: [████████░░░░░░░░░░░░] 42% (Còn 580 tr)  │ │
│ │   Chế độ kế toán áp dụng: SỔ DOANH THU S1a-HKD                     │ │
│ │                                                                    │ │
│ │   [ 📄 XUẤT SỔ DOANH THU S1a-HKD (Khu vực chạm 48px) ]             │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🔔 GIAO DỊCH CẦN XÁC NHẬN (1 khoản biến động cần phân loại)        │ │
│ │ Giao dịch 35.000.000 đ ghi nhận lúc 22h30 đêm qua.                 │ │
│ │ [ Xác nhận doanh thu bán hàng ]   [ Giao dịch nội bộ / Vốn cá nhân ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ THANH ĐIỀU HƯỚNG ĐÁY (BOTTOM NAV - CAO 64px, VÙNG CHẠM 48px)       │ │
│ │   [ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ sách ]   [ 📋 Lịch sử ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

#### Màn hình 2: Hạn Mức Tín Dụng Tham Khảo & Gợi Ý Gói Vay — Route: `/passport`
*Thay thanh trượt bằng 4 thẻ chọn nhanh (Chips 48px), tích hợp mô-đun Smart Loan Matching hiển thị 2 dòng sản phẩm đối tác, đánh giá an toàn FCFDS, nút nộp hồ sơ chuẩn 48px và khung lưu ý pháp lý theo Luật Các TCTD số 32/2024/QH15:*

```
┌────────────────────────────────────────────────────────────────────────┐
│ [← Trở về]        HẠN MỨC TÍN DỤNG THAM KHẢO           [Chế độ Bình Dân]│
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ ⭐ ĐÁNH GIÁ HỒ SƠ DÒNG TIỀN: HẠNG A (Dòng tiền ổn định)            │ │
│ │ Hạn mức ước tính dựa trên doanh thu kiểm chứng qua FCFDS:          │ │
│ │                                                                    │ │
│ │            HẠN MỨC ĐỀ XUẤT: 150.000.000 đ                          │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🎚️ CHỌN NHU CẦU VỐN NHẬP HÀNG (Thẻ chọn kích thước 48px):          │ │
│ │                                                                    │ │
│ │   [ 30 Triệu ]   [ 50 Triệu ]   [● 100 Triệu ]   [ Tối Đa (150Tr) ]│ │
│ │                                                                    │ │
│ │ Thời hạn trả góp:  ( ) 6 tháng    (●) 12 tháng    ( ) 18 tháng     │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🤝 GÓI VAY ĐỐI TÁC THAM KHẢO (SMART LOAN MATCHING)                 │ │
│ │ Động cơ FCFDS đối soát nghĩa vụ trả góp với dòng tiền thặng dư:    │ │
│ ├────────────────────────────────────────────────────────────────────┤
│ │ [NHÓM 1: VAY TÍN CHẤP THEO DÒNG TIỀN GIAO DỊCH]                    │
│ │                                                                    │
│ │ 🏦 GÓI 1: NGÂN HÀNG QUÂN ĐỘI (MBBANK) x KIOTVIET                   │
│ │ • Lãi suất tham khảo: 1.10%/tháng (~13.2%/năm)                     │
│ │ • Trả góp (Gốc + Lãi): 9.250.000 đ/tháng                           │
│ │ • Đánh giá FCFDS: [🟢 Phù hợp] — Chiếm 18% dòng tiền thặng dư      │
│ │   ==> Nghĩa vụ trả nợ nằm trong biên độ an toàn của dòng tiền.     │
│ │ [ CHỌN GÓI & KẾT NỐI HỒ SƠ (Nút cao 48px) ]                        │
│ │                                                                    │
│ │ 🏦 GÓI 2: TECHCOMBANK x MISA LENDING                               │
│ │ • Lãi suất tham khảo: 1.20%/tháng (~14.4%/năm)                     │
│ │ • Trả góp (Gốc + Lãi): 9.350.000 đ/tháng                           │
│ │ • Đánh giá FCFDS: [🟢 Phù hợp] — Chiếm 19% dòng tiền thặng dư      │
│ │   ==> Quy trình tiếp nhận hồ sơ trực tuyến (Thông tư 64/2024/TT).  │
│ │ [ CHỌN GÓI & KẾT NỐI HỒ SƠ (Nút cao 48px) ]                        │
│ ├────────────────────────────────────────────────────────────────────┤
│ │ [NHÓM 2: VAY SẢN XUẤT KINH DOANH CÓ TÀI SẢN BẢO ĐẢM]               │
│ │                                                                    │
│ │ 🏦 GÓI 3: VIETCOMBANK — TIẾP SỨC HỘ KINH DOANH MỞ RỘNG             │
│ │ • Lãi suất ưu đãi: 4.60%/năm (Cố định 12 tháng đầu)                │
│ │ • Trả góp (Gốc + Lãi): 8.700.000 đ/tháng                           │
│ │ • Đánh giá FCFDS: [🟢 Tối ưu] — Chiếm 17% dòng tiền thặng dư       │
│ │   ==> Áp dụng cho hộ mở rộng quy mô, có tài sản bảo đảm.          │
│ │ [ CHỌN GÓI & KẾT NỐI HỒ SƠ (Nút cao 48px) ]                        │
│ │                                                                    │
│ │ 🏦 GÓI 4: VPBANK — HỘ KINH DOANH PHÁT TRIỂN                        │
│ │ • Lãi suất ưu đãi: 4.99%/năm (Hạn mức theo giá trị tài sản)        │
│ │ • Trả góp (Gốc + Lãi): 8.750.000 đ/tháng                           │
│ │ • Đánh giá FCFDS: [🟢 Phù hợp] — Chiếm 17% dòng tiền thặng dư      │
│ │   ==> Điều kiện trả nợ trước hạn theo biểu phí của ngân hàng       │
│ │ [ CHỌN GÓI & KẾT NỐI HỒ SƠ (Nút cao 48px) ]                        │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🛡️ LƯU Ý PHÁP LÝ (LEGAL DISCLAIMER):                               │ │
│ │ BelieveLedger là nền tảng công nghệ kết nối, không phải Tổ chức tín│ │
│ │ dụng (Căn cứ Luật Các TCTD số 32/2024/QH15). Mọi khoản vay được    │ │
│ │ thẩm định và phê duyệt bởi Ngân hàng đối tác thông qua cơ chế ủy   │ │
│ │ quyền dữ liệu tự nguyện (Explicit Opt-in Consent theo quy định của │ │
│ │ pháp luật về bảo vệ dữ liệu cá nhân và Thông tư 64/2024/TT-NHNN).  │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ [ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ sách ]   [ 📋 Lịch sử ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

#### Màn hình 3: Quản Lý Sổ Sách Thuế & Phân Loại Ngành Nghề S2a — Route: `/books`
*Trực quan hóa 3 trạng thái giám sát ngưỡng 1 tỷ, cảnh báo HĐĐT máy tính tiền theo NĐ 141/2026/NĐ-CP, và Modal chọn nhóm ngành thuế:*

```
┌────────────────────────────────────────────────────────────────────────┐
│ [← Trở về]          QUẢN LÝ SỔ SÁCH KẾ TOÁN THUẾ 2026  [Chế độ Bình Dân]│
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🛡️ TRẠNG THÁI: DOANH THU TRONG HẠN MỨC MIỄN THUẾ (TT 152/2025/TT)   │ │
│ │ Dữ liệu sổ sách được đối soát định kỳ với dòng tiền thanh toán.      │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 📊 THEO DÕI NGƯỠNG MIỄN THUẾ 1 TỶ ĐỒNG (Nghị định 141/2026/NĐ-CP)   │ │
│ │                                                                    │ │
│ │   Doanh thu lũy kế 2026:    420.000.000 đ / 1.000.000.000 đ         │ │
│ │   Tiến trình ngưỡng thuế:   [████████░░░░░░░░░░░░] 42%               │ │
│ │                                                                    │ │
│ │   💡 THEO DÕI NGHĨA VỤ THUẾ: Còn 580 triệu đồng trước ngưỡng 1 tỷ.  │ │
│ │   Cơ sở thuộc diện miễn thuế GTGT & TNCN theo NĐ 141/2026/NĐ-CP.    │ │
│ │   Chế độ kế toán áp dụng: SỔ DOANH THU S1a-HKD (TT 152/2025/TT-BTC).│ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 📑 XUẤT DỮ LIỆU SỔ SÁCH LƯU TRỮ (THÔNG TƯ 152/2025/TT-BTC)          │ │
│ │ Kỳ báo cáo: [ Quý 3 / 2026 ▼ ]                                     │ │
│ │                                                                    │ │
│ │ [ 📥 TẢI SỔ DOANH THU S1a (EXCEL) ]   [ 📄 TẢI BẢN IN PDF A4 ]     │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ MODAL PHÂN LOẠI KHI DOANH THU VƯỢT NGƯỠNG 1 TỶ (ÁP DỤNG MẪU S2a):   │ │
│ │ "Chọn nhóm ngành kinh doanh để áp dụng đúng tỷ lệ % thuế theo TT152"│ │
│ │ [●] 1. Phân phối hàng hóa (Tạp hóa, bán lẻ): 1.5% (GTGT 1%, TNCN 0.5%)│ │
│ │ [ ] 2. Dịch vụ ăn uống, F&B, lưu trú: 7% (GTGT 5%, TNCN 2%)       │ │
│ │ [ ] 3. Sản xuất, vận tải, dịch vụ kèm hàng: 4.5% (GTGT 3%, TNCN 1.5%)│ │
│ │ [ ] 4. Hoạt động kinh doanh khác: 3% (GTGT 2%, TNCN 1%)            │ │
│ │                                                                    │ │
│ │ [ XÁC NHẬN VÀ XUẤT SỔ S2a-HKD (Cao 48px) ]                         │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ [ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ sách ]   [ 📋 Lịch sử ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

#### Màn hình 4: Lịch Sử Dòng Tiền & Cập Nhật Giao Dịch — Route: `/transactions`
*Kết nối SSE cập nhật giao dịch thời gian thực, phân loại giao dịch minh bạch:*

```
┌────────────────────────────────────────────────────────────────────────┐
│ [← Trở về]          NHẬT KÝ GIAO DỊCH THU CHI          [Chế độ Bình Dân]│
├────────────────────────────────────────────────────────────────────────┤
│ [ Bộ lọc: Hôm nay ▼ ]  [ Tất cả khoản thu/chi ▼ ]   [ 🔍 Tìm kiếm... ] │
├────────────────────────────────────────────────────────────────────────┤
│ HÔM NAY (09/09/2026) — Doanh thu thực nhận: 18.500.000 đ (30 giao dịch)│
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🟢 +35.000 đ     11:42   VietQR - Bàn số 4 (Trà sữa + Cafe)        │ │
│ │                  Đã vào tài khoản VietinBank • Mã GD: #8921        │ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ 🟢 +120.000 đ    11:35   VietQR - Khách mang về (Cơm trưa 3 suất)   │ │
│ │                  Đã vào tài khoản VietinBank • Mã GD: #8920        │ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ 🔴 -1.500.000 đ  08:15   Chi tiền mặt - Nhập hàng hóa & vật tư      │ │
│ │                  Đã ghi vào Sổ Quỹ • Phiếu chi: #PC-042            │ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ ⚠️ +35.000.000 đ 07:10   Chuyển khoản - Nguyễn Văn B               │ │
│ │                  Giao dịch giá trị lớn • [Xác nhận giao dịch]      │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ [ + GHI NHẬN THU/CHI TIỀN MẶT TẠI QUẦY (Khu vực chạm 48px) ]          │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ [ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ sách ]   [ 📋 Lịch sử ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

#### Màn hình 5: Quản Lý Chia Sẻ Dữ Liệu Tín Dụng & Thu Hồi Quyền — Route: `/consent`
*Bỏ pre-ticked box, thời hạn $\le 180$ ngày (TT 64/2024), Modal cảnh báo hệ quả khi bấm thu hồi:*

```
┌────────────────────────────────────────────────────────────────────────┐
│ [← Trở về]          QUẢN LÝ ỦY QUYỀN CHIA SẺ DỮ LIỆU   [Chế độ Bình Dân]│
├────────────────────────────────────────────────────────────────────────┤
│ 🛡️ Dữ liệu dòng tiền được bảo vệ theo Nghị định 13/2023/NĐ-CP,         │
│    Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và TT 64/2024/TT-NHNN.     │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│ TỔ CHỨC TÍN DỤNG ĐANG ĐƯỢC ỦY QUYỀN TRUY CẬP DỮ LIỆU:                  │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🏦 NGÂN HÀNG TMCP CÔNG THƯƠNG VIỆT NAM (VIETINBANK)                 │ │
│ │ • Mục đích: Thẩm định cấp vốn nhập hàng hạn mức 150 triệu           │ │
│ │ • Dữ liệu chia sẻ: Doanh thu thực nhận và ước tính nghĩa vụ trả nợ  │ │
│ │ • Thời hạn còn lại: Còn 85 ngày (Tự động hết hiệu lực theo TT64)    │ │
│ │                                                                    │ │
│ │ [ 🛑 THU HỒI QUYỀN TRUY CẬP (Thao tác tức thì - Nút 48px) ]         │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ MODAL XÁC NHẬN KHI BẤM DỪNG CHIA SẺ (REVOCATION IMPACT WARNING):    │ │
│ │ "⚠️ Lưu ý: Khi thu hồi quyền chia sẻ dữ liệu với VietinBank, quá    │ │
│ │  trình thẩm định hồ sơ hạn mức 100 triệu đang xử lý sẽ bị tạm dừng. │ │
│ │  Xác nhận thực hiện thu hồi?"                                       │ │
│ │  [ GIỮ KẾT NỐI VAY VỐN ]              [ XÁC NHẬN THU HỒI ]         │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ [ + KẾT NỐI VÀ CHIA SẺ VỚI NGÂN HÀNG KHÁC (Khu vực chạm 48px) ]       │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ [ 🏠 Tổng quan ]   [ 💳 Vốn vay ]   [ 🛡️ Sổ sách ]   [ 📋 Lịch sử ]│ │
│ └────────────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### 6.2. Thiết kế Chi tiết 4 Luồng Hành động Trọng tâm Tối đa 3 Bước Thao tác

#### Luồng A: Cập Nhật Doanh Thu Thực Nhận & Biểu Ngữ Thông Báo (1 thao tác)
- **Mục tiêu**: Chủ cơ sở kinh doanh theo dõi trực quan doanh thu thực nhận trong ngày ngay khi mở giao diện.
- **Quy trình 1 thao tác**:
  + *Thao tác 1*: Truy cập ứng dụng BelieveLedger (tại `/dashboard`).
  + *Kết quả hiển thị*: Khối thẻ **"DOANH THU THỰC NHẬN HÔM NAY"** thể hiện giá trị doanh thu từ `todayTransactions`, bóc tách giữa VietQR và tiền mặt.
  + *Khi có giao dịch mới*: Sự kiện SSE cập nhật dữ liệu, kích hoạt Biểu ngữ thông báo **28px Bold** trong 3 giây.
  + *Bảo mật tại quầy*: Chọn biểu tượng `[👁️]` để ẩn toàn bộ số tiền trên màn hình khi cần bảo mật thông tin kinh doanh.

#### Luồng B: Tra Cứu Hạn Mức Tín Dụng & Lựa Chọn Khoản Vay (2 thao tác)
- **Mục tiêu**: Hỗ trợ chủ cơ sở tra cứu hạn mức vốn vay tham khảo và số tiền trả góp hàng tháng tương ứng mà không cần thao tác phức tạp.
- **Quy trình 2 thao tác**:
  + *Thao tác 1*: Tại Dashboard, chọn Thẻ **"HẠN MỨC VAY THAM KHẢO"** (hoặc tab Vốn Vay ở thanh điều hướng đáy).
  + *Thao tác 2*: Chọn 1 trong 4 thẻ hạn mức kích thước 48px: `[ 30 Triệu ]`, `[ 50 Triệu ]`, `[ 100 Triệu ]`, hoặc `[ Tối Đa (150Tr) ]`.
  + *Kết quả*: Bảng tính tự động cập nhật: *"Mỗi tháng trả góp cả gốc và lãi: 9.150.000 đ/tháng — Chiếm 18% dòng tiền thặng dư hàng tháng, nằm trong hạn mức an toàn theo đánh giá FCFDS"*.

#### Luồng C: Ủy Quyền Chia Sẻ Dữ Liệu Tín Dụng & Thu Hồi Quyền (3 thao tác)
- **Mục tiêu**: Thiết lập quyền truy cập dữ liệu phục vụ thẩm định cấp tín dụng, tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, Nghị định 13/2023/NĐ-CP và Thông tư 64/2024/TT-NHNN.
- **Quy trình 3 thao tác**:
  + *Thao tác 1*: Tại màn hình Vốn vay, chọn nút: **"KẾT NỐI HỒ SƠ VỚI NGÂN HÀNG"**.
  + *Thao tác 2*: Chọn ngân hàng đối tác và thiết lập thời hạn ủy quyền (Mặc định: *90 ngày*, giới hạn $\le 180$ ngày theo quy định).
  + *Thao tác 3*: Chủ động tích chọn các trường dữ liệu cần chia sẻ (không tích sẵn) và bấm **"XÁC NHẬN ỦY QUYỀN"**.
  + *Kết quả*: Giao diện ghi nhận trạng thái ủy quyền và thông báo thời hạn truy cập hiệu lực.
  + *Quyền thu hồi*: Khi bấm "Thu hồi quyền truy cập", hộp thoại xác nhận hiển thị nhằm cảnh báo khả năng gián đoạn quy trình thẩm định nếu hồ sơ đang được ngân hàng xử lý.

#### Luồng D: Xuất Sổ Kế Toán S1a/S2a Kèm Phân Loại Nhóm Ngành (2 thao tác)
- **Mục tiêu**: Xuất sổ kế toán theo quy định tại Thông tư 152/2025/TT-BTC phục vụ nhu cầu lưu trữ hoặc cung cấp thông tin khi có yêu cầu.
- **Quy trình 2 thao tác**:
  + *Thao tác 1*: Tại Dashboard, chọn Thẻ **"QUẢN LÝ SỔ SÁCH KẾ TOÁN THUẾ"** (chuyển sang `/books`).
  + *Thao tác 2*: Chọn **"TẢI BẢN IN PDF A4"** (hoặc "Tải File Excel").
  + *Xử lý phân loại nghiệp vụ*:
    * Nếu doanh thu lũy kế $\le 1$ tỷ đồng: Xuất mẫu sổ doanh thu S1a-HKD theo quy định.
    * Nếu doanh thu lũy kế $> 1$ tỷ đồng: Giao diện hiển thị hộp thoại chọn nhóm ngành kinh doanh (Phân phối hàng hóa 1.5%, Dịch vụ ăn uống 7%, Sản xuất 4.5%, Khác 3%) $\rightarrow$ Cập nhật tham số `industry_group` $\rightarrow$ Xuất mẫu sổ doanh thu và thuế S2a-HKD đầy đủ trường thông tin bắt buộc, hạn chế phát sinh lỗi HTTP 400.

---

### 6.3. Bản Vẽ Wireframe & Công Thái Học Cổng Xác Thực (Route `/login`): 3 Segmented Tabs Cho 8 Demo Personas & Chống Sai Lệch Số Liệu

#### 6.3.1. Bối Cảnh & Mục Tiêu Thiết Kế
Cổng Đăng nhập (`LoginPage`) phục vụ hai chức năng song hành:
1. **Môi trường Trải nghiệm Khảo sát & Đánh giá Nhanh (Live Evaluation & Jury Inspection)**: Cho phép Ban Giám khảo, Nhà đầu tư và Kiểm toán viên truy cập tức thì vào 8 kịch bản hồ sơ điển hình chỉ với **1 cú nhấp chuột (1-Click Switch)**, không cần nhập tài khoản mật khẩu thủ công.
2. **Cổng Xác thực Tiêu chuẩn**: Tiếp nhận thông tin đăng nhập thực tế của chủ hộ với cơ chế ghi nhớ email an toàn và bảo mật mật khẩu.

#### 6.3.2. Bản Vẽ Wireframe ASCII Cổng Đăng Nhập (`/login`)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CỔNG ĐĂNG NHẬP BELIEVELEDGER                    │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│                  [ 🛡️ BIỂU TƯỢNG BELIEVELEDGER ]                       │
│                     NỀN TẢNG ĐỐI SOÁT DÒNG TIỀN                        │
│             HỘ CHIẾU TÍN DỤNG DÀNH CHO HỘ KINH DOANH 2026              │
│                                                                        │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ 🎯 TRẢI NGHIỆM NHANH DÀNH CHO HỘ KINH DOANH & ĐỐI TÁC THẨM ĐỊNH:   │ │
│ │                                                                    │ │
│ │  ┌─────────────────┬───────────────────┬────────────────────────┐  │ │
│ │  │ [●] HỘ KD (3)   │ [ ] NGÂN HÀNG (3) │ [ ] CƠ QUAN THUẾ (2)   │  │ │
│ │  └─────────────────┴───────────────────┴────────────────────────┘  │ │
│ │                                                                    │ │
│ │  • [ Cà Phê Xanh ] — F&B Quận 1 | FHS 30 (Hạng D - Dòng tiền âm)    │ │
│ │    *Kịch bản cảnh báo rủi ro thanh khoản & kích hoạt chốt an toàn* │ │
│ │                                                                    │ │
│ │  • [ Tiệm Bánh Hoa Mai ] — Bán lẻ | FHS 68 (Hạng B - Vừa sức)      │ │
│ │    *Kịch bản hạn mức tín chấp an toàn 50–100 triệu, sổ S1a-HKD*    │ │
│ │                                                                    │ │
│ │  • [ Gốm Sứ Bát Tràng ] — Thủ công mỹ nghệ | FHS 88 (Hạng A)        │ │
│ │    *Kịch bản doanh thu > 1 tỷ, nộp thuế theo % doanh thu S2a-HKD*   │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│  ────────── HOẶC ĐĂNG NHẬP BẰNG TÀI KHOẢN ĐÃ ĐĂNG KÝ ──────────        │
│                                                                        │
│  Địa chỉ Email hoặc Mã số thuế:                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ demo-hkd@believeledger.vn                                        │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Mật khẩu truy cập:                                                    │
│  ┌──────────────────────────────────────────────────────┬───────────┐  │
│  │ ••••••••••••                                         │ [👁️ Hiện] │  │
│  └──────────────────────────────────────────────────────┴───────────┘  │
│                                                                        │
│  [✓] Ghi nhớ tài khoản trên thiết bị này       Quên mật khẩu?          │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │              [ ĐĂNG NHẬP VÀO CỔNG HỘ KINH DOANH ]                │  │
│  │                   (Khu vực chạm chuẩn 48px)                      │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Chưa có tài khoản cơ sở? [ Đăng ký mở sổ kế toán số miễn phí ngay ]   │
│                                                                        │
│ ────────────────────────────────────────────────────────────────────── │
│  Hệ thống vận hành theo Nghị định 141/2026/NĐ-CP & Luật 91/2025/QH15   │
└────────────────────────────────────────────────────────────────────────┘
```

#### 6.3.3. Quy Chuẩn Kỹ Thuật Độc Quyền Cổng Xác Thực
- **Chống sai lệch số liệu (Data Integrity Guarantee)**: Tài khoản demo *Cà Phê Xanh* được định danh chuẩn xác là **FHS 30 (Hạng D - Báo động thâm hụt dòng tiền)**, loại bỏ triệt để việc hiển thị sai lệch điểm số ảo (FHS 88) trên thẻ lựa chọn. Điều này giúp Ban Giám khảo kiểm chứng trung thực tính năng cảnh báo sớm rủi ro dòng tiền và tự động kích hoạt chốt an toàn tín dụng.
- **Phân tách ranh giới vai trò 3 Cổng**: Chia 8 tài khoản demo thành 3 Segmented Tabs tương ứng với 3 đối tượng thể chế, ngăn chặn nhầm lẫn giữa chức năng của Chủ hộ kinh doanh, Cán bộ tín dụng ngân hàng và Cán bộ cơ quan thuế.

---

### 6.4. Bản Vẽ Wireframe Cổng Đăng Ký Tài Khoản Mới (Route `/register`): Tuân Thủ OWASP, Luật 91/2025, NĐ 141/2026 & 4 Nhóm Ngành TT 40/2021

#### 6.4.1. Bản Vẽ Wireframe ASCII Cổng Đăng Ký (`/register`)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ĐĂNG KÝ MỞ SỔ KẾ TOÁN SỐ                        │
│             DÀNH CHO HỘ KINH DOANH & CÁ NHÂN KINH DOANH                │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  Tên Cơ Sở / Hộ Kinh Doanh:                                            │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Tiệm Bánh Hoa Mai                                                │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Mã Số Thuế (10 hoặc 13 chữ số theo chuẩn Tổng Cục Thuế):              │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 0312345678                                           [✓ Hợp lệ]  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Lĩnh Vực Hoạt Động & Nhóm Ngành Thuế (Phụ lục I Thông tư 40/2021):    │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ [▼] Nhóm 3: Sản xuất, vận tải, dịch vụ F&B (Thuế 4.5% = 3% GTGT)  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Quy Mô Doanh Thu Dự Kiến Hàng Năm (Nghị định 141/2026/NĐ-CP):         │
│  ┌──────────────────────────────────┬───────────────────────────────┐  │
│  │ (●) Dưới 1 Tỷ Đồng/Năm           │ ( ) Trên 1 Tỷ Đồng/Năm        │  │
│  │ [ Miễn thuế GTGT & TNCN - S1a ]  │ [ Kê khai nộp theo % - S2a ]  │  │
│  └──────────────────────────────────┴───────────────────────────────┘  │
│                                                                        │
│  Email liên hệ chính thức:                                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ chuho@tiembanhhoamai.vn                                          │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Mật khẩu bảo vệ (Tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số):    │
│  ┌──────────────────────────────────────────────────────┬───────────┐  │
│  │ •••••••••••••                                        │ [Độ mạnh] │  │
│  └──────────────────────────────────────────────────────┴───────────┘  │
│                                                                        │
│  Xác nhận lại mật khẩu:                                                │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ •••••••••••••                                        [✓ Khớp mật]│  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Cam kết thể chế & Bảo vệ dữ liệu (Explicit Opt-in theo Luật 91/2025):  │
│  [ ] Tôi đồng ý mở sổ kế toán số theo Thông tư 152/2025/TT-BTC và ủy   │
│      quyền cho BelieveLedger chuẩn hóa dữ liệu dòng tiền phục vụ hỗ trợ │
│      kê khai thuế và kết nối tín dụng an toàn theo Nghị định 356/2025. │
│      (Bắt buộc chủ động tích chọn - Không tự động kích hoạt)           │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                 [ HOÀN TẤT ĐĂNG KÝ VÀ MỞ SỔ ]                    │  │
│  │                   (Khu vực chạm chuẩn 48px)                      │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│  Đã có tài khoản? [ Đăng nhập ngay ]                                    │
└────────────────────────────────────────────────────────────────────────┘
```

#### 6.4.2. Các Ràng Buộc Kiểm Chuẩn Phía Client (Client-Side Validation Guardrails)
1. **Chuẩn Mật khẩu OWASP**:
   Mật khẩu bắt buộc có chiều dài tối thiểu 8 ký tự, đồng thời chứa cả chữ cái (`[a-zA-Z]`) và số (`[0-9]`). Hiển thị cảnh báo lỗi tức thì nếu người dùng chỉ nhập toàn số hoặc toàn chữ.
2. **Khớp mật khẩu thời gian thực (Live Confirm Password Match)**:
   Trường xác nhận mật khẩu kiểm tra tương quan ngay khi nhập (`onChange`), phản hồi biểu tượng xanh `[✓ Khớp]` hoặc cảnh báo đỏ `[Mật khẩu chưa khớp]`, ngăn chặn việc tạo tài khoản với mật khẩu gõ nhầm.
3. **Định dạng Mã số thuế (MST Validator)**:
   Áp dụng biểu thức chính quy (Regex) `^(\d{10}|\d{13}|\d{10}-\d{3})$` để xác thực định dạng mã số thuế của Hộ kinh doanh cá thể (10 số) hoặc chi nhánh trực thuộc (13 số).
4. **Phân Luồng Thể Chế Thuế Tự Động Theo Ngưỡng 1 Tỷ**:
   Khi chọn mức doanh thu $\le 1$ tỷ/năm, hệ thống tự động gán biểu mẫu mặc định là **Mẫu S1a-HKD** (miễn thuế). Khi chọn $> 1$ tỷ/năm, hệ thống yêu cầu chọn nhóm ngành nghề theo Thông tư 40/2021/TT-BTC và kích hoạt phân hệ **Mẫu S2a-HKD** kèm tính năng giám sát hóa đơn điện tử khởi tạo từ máy tính tiền.
5. **Quy tắc Explicit Opt-in (Luật 91/2025/QH15 & Nghị định 356/2025/NĐ-CP)**:
   Ô tích cam kết bảo vệ dữ liệu cá nhân **mặc định là `false` (bỏ trống)**. Nút *"HOÀN TẤT ĐĂNG KÝ"* ở trạng thái vô hiệu hóa (`disabled`) cho đến khi người dùng chủ động đọc và tích chọn vào ô này.

---

## 7. KẾ HOẠCH TRIỂN KHAI SHIFT-LEFT & MINH BẠCH KIỂM THỬ (ROADMAP)

Áp dụng nguyên tắc **Shift-Left**: Xây dựng cấu trúc `DualModeContext` ngay từ **Tuần 1 của Giai đoạn 1** nhằm đảm bảo việc tinh chỉnh thuật ngữ hiển thị không gây ảnh hưởng đến các trường dữ liệu chuyên môn dùng trong phân hệ kế toán và tín dụng.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   LỘ TRÌNH TRIỂN KHAI SHIFT-LEFT 3 GIAI ĐOẠN           │
├────────────────────────────────────────────────────────────────────────┤
│ GIAI ĐOẠN 1 (Tuần 1 - 2) — NỀN TẢNG CHẾ ĐỘ KÉP & CHUẨN HÓA PHÁP LÝ:    │
│ • Triển khai DualModeContext với cơ chế Session Timeout 30 phút.       │
│ • Chuẩn hóa Bảng thuật ngữ giao diện (20 thuật ngữ bình dân).          │
│ • Cập nhật luồng ủy quyền: DEFAULT_FIELDS = false (bỏ tích chọn sẵn). │
│ • Điều chỉnh kích thước nút bấm tối thiểu 48px trong CSS.              │
│ • Đồng bộ định danh cơ sở kinh doanh động từ API /api/v1/auth/me.      │
│ • Chuẩn hóa căn cứ pháp lý: Thông tư 152/2025/TT-BTC & Merkle RFC 6962.│
├────────────────────────────────────────────────────────────────────────┤
│ GIAI ĐOẠN 2 (Tuần 3 - 4) — CÔNG THÁI HỌC GIAO DIỆN & TÍCH HỢP SỰ KIỆN: │
│ • Tính toán doanh thu thực nhận trực tiếp từ todayTransactions.        │
│ • Kết nối sự kiện SSE /events/transactions & Biểu ngữ thông báo 28px.  │
│ • Triển khai Chế độ ẩn số liệu bảo mật (Privacy Display Mode) [👁️].    │
│ • Thiết lập Thanh điều hướng đáy (Bottom Navigation Bar) chuẩn 48px.   │
│ • Chuyển đổi bố cục di động sang 1 cột cuộn dọc & tương phản cao.     │
│ • Hộp thoại phân loại nhóm ngành S2a tự động theo ngưỡng 1 tỷ.         │
├────────────────────────────────────────────────────────────────────────┤
│ GIAI ĐOẠN 3 (Tuần 5 - 6) — ĐỒNG BỘ HỒ SƠ TÍN DỤNG, KIỂM THỬ & BÀN GIAO:│
│ • Đóng gói Hồ sơ Dòng tiền Vay vốn (Digital Cashflow Dossier) chuẩn hóa│
│ • Tối ưu luồng cảnh báo hệ quả khi thu hồi ủy quyền dữ liệu.          │
│ • Kiểm thử hồi quy toàn diện bộ test suite backend (172/172 passed).   │
│ • Thiết lập bộ kiểm thử tự động cho ViewModel Selectors trên Frontend. │
│ • Thử nghiệm người dùng tại 10 cơ sở kinh doanh thực tế và bàn giao.   │
└────────────────────────────────────────────────────────────────────────┘
```

### 7.1. Giai đoạn 1: Triển Khai `DualModeContext`, Chuẩn Hóa Thuật Ngữ Giao Diện & Nút Bấm 48px
- **Thời gian**: Tuần 1 đến Tuần 2.
- **Nhiệm vụ trọng tâm**:
  1. *Shift-Left*: Thiết lập `DualModeContext.tsx` và `DualModeToggle.tsx` trong Tuần 1. Tích hợp cơ chế tự động chuyển về chế độ mặc định sau 30 phút không thao tác (`PRO_TIMEOUT_MS = 30 * 60 * 1000`).
  2. Rà soát và cập nhật 15 điểm nghẽn nhận thức bằng các thuật ngữ chuẩn hóa trong Bảng Từ Điển trên toàn bộ giao diện (`StressTestView`, `PassportPage`, `CrossReferenceMatrix`, `ForecastPage`, `ExplainableAIPanel`).
  3. Tuân thủ Nghị định 13/2023/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 tại `ConsentPage.tsx:55-58`: Chuyển `DEFAULT_FIELDS` thành `false`, yêu cầu người dùng chủ động lựa chọn các trường dữ liệu cần chia sẻ.
  4. Cập nhật `frontend/src/index.css`: Đảm bảo chiều cao nút bấm đạt kích thước tối thiểu 48px đối với các lớp giao diện chính.
  5. Đồng bộ thông tin định danh cơ sở kinh doanh từ API `/api/v1/auth/me`, loại bỏ các chuỗi ký tự gán cứng.
  6. Chuẩn hóa dẫn chiếu văn bản: Áp dụng Thông tư 152/2025/TT-BTC; chuẩn hóa mô tả kỹ thuật sang SHA-256 (FIPS 180-4) và Cây Merkle RFC 6962.
- **Tiêu chí nghiệm thu Giai đoạn 1**:
  - Chuyển đổi trạng thái giao diện hoạt động ổn định và lưu trạng thái vào `localStorage`.
  - Các ô tích chọn chia sẻ dữ liệu không bị kích hoạt sẵn khi mở màn hình.
  - Các nút tương tác chính đạt chiều cao $\ge 48$px.

### 7.2. Giai đoạn 2: Tích Hợp SSE, Chế Độ Ẩn Số Liệu & Bố Cục Tương Phản Cao
- **Thời gian**: Tuần 3 đến Tuần 4.
- **Nhiệm vụ trọng tâm**:
  1. Chuẩn hóa bộ chọn `selectMerchantDashboard` (Mục 4.5), tính toán doanh thu thực nhận trong ngày từ `todayTransactions`, bóc tách `annualRev`, phân tách 3 trạng thái `safe/near_threshold/taxable`.
  2. Kết nối luồng sự kiện thời gian thực SSE (`/api/v1/events/transactions`) và hiển thị Biểu ngữ thông báo 28px trong 3 giây khi phát sinh giao dịch mới.
  3. Thiết lập Chế độ ẩn số liệu bảo mật (`Privacy Display Mode`) chuyển đổi định dạng số tiền thành ký tự ẩn (`•••••••• đ`), lưu trạng thái vào `localStorage`.
  4. Triển khai Thanh điều hướng đáy (`Bottom Navigation Bar`) gồm 4 mục chính cố định ở chân màn hình di động.
  5. Tối ưu bố cục responsive: Chuyển toàn bộ các khối nội dung trọng tâm sang 1 cột cuộn dọc (`grid-cols-1 space-y-4`) trên màn hình nhỏ; bổ sung bảng màu tương phản cao hỗ trợ quan sát trong điều kiện ánh sáng mạnh ngoài trời.
  6. Xây dựng hộp thoại phân loại nhóm ngành phục vụ mẫu sổ S2a khi doanh thu lũy kế vượt ngưỡng 1 tỷ đồng.
- **Tiêu chí nghiệm thu Giai đoạn 2**:
  - Giao diện cập nhật sự kiện giao dịch mới qua SSE trong thời gian dưới 500ms.
  - Chế độ ẩn số liệu hoạt động đồng bộ trên toàn bộ các màn hình hiển thị.
  - Giao diện hiển thị ổn định trên smartphone, không bị tràn dòng hoặc vỡ khung kể cả khi tỷ lệ phông chữ phóng to 140%.

### 7.3. Giai đoạn 3: Hoàn Thiện Hồ Sơ Dòng Tiền Vay Vốn, Kiểm Thử Hệ Thống & Bàn Giao
- **Thời gian**: Tuần 5 đến Tuần 6.
- **Nhiệm vụ trọng tâm**:
  1. Chuẩn hóa cấu trúc **Hồ sơ Dòng tiền Vay vốn (Digital Cashflow Dossier)** định dạng 1 trang PDF hỗ trợ chủ cơ sở kinh doanh lưu trữ hoặc cung cấp cho ngân hàng khi có nhu cầu.
  2. Hoàn thiện mô-đun **Gợi Ý Gói Vay Phù Hợp (Smart Loan Matching)** tại `PassportPage` nhằm đơn giản hóa việc tra cứu và kết nối hồ sơ.
  3. Tích hợp hộp thoại xác nhận cảnh báo hệ quả khi thực hiện thu hồi ủy quyền chia sẻ dữ liệu tại `ConsentPage`.
  4. Cấu hình môi trường kiểm thử Vitest và bổ sung unit tests cho mô-đun `merchantSelectors.ts`.
  5. Thực hiện kiểm thử hồi quy toàn diện hệ thống.
- **Tiêu chí nghiệm thu Giai đoạn 3 & Kết quả Kiểm thử Kỹ thuật**:
  - **Kết quả kiểm thử thực nghiệm**: **Bộ kiểm thử backend vượt qua 172/172 bài test (tỷ lệ 100%), bao gồm các kiểm thử về FCFDS, Merkle Tree, K-Anonymity, Triangulation và tính toán trả góp**.
  - **Chuẩn hóa dữ liệu kiểm thử**: Bài kiểm thử tại `tests/test_f1_passport_indicators.py:56` được thiết lập mốc thời gian giao dịch bảo đảm chu kỳ 6 tháng cách biệt với các phát sinh doanh thu và chi phí tương ứng, đưa hệ số biến thiên về mức $CV = 6.17\% < 25\%$, điểm số ổn định doanh thu đạt $93.8 \ge 60.0$, sinh ra đầy đủ mã trạng thái `['R1', 'PR-02']`. Toàn bộ test suite backend đạt kết quả **172/172 passed, 0 failed**.
  - Toàn bộ unit tests của ViewModel Selectors trên frontend thực thi thành công trên môi trường kiểm thử.
  - Frontend hoàn tất quá trình biên dịch (0 lỗi).
  - 4 luồng nghiệp vụ cốt lõi hoàn thành trong $\le 3$ bước thao tác.

---

## 8. MA TRẬN ĐỐI SOÁT MÃ NGUỒN THỰC TẾ & CĂN CỨ PHÁP LÝ 2026

### 8.1. Ma Trận Đối Soát Đường Dẫn Tệp Tin & Dòng Mã Nguồn Thực Tế Trong Codebase
Bảng đối soát dưới đây ghi nhận chi tiết các dòng code và đường dẫn tệp tin trong codebase phục vụ công tác rà soát và triển khai:

| STT | Khái niệm / Vấn đề Kiểm toán | Đường dẫn File Mã nguồn Chính xác | Số Dòng Code | Hiện trạng Đoạn mã trong Codebase | Đánh giá & Giải pháp Triển khai |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | Chỉ số DSCR gây quá tải nhận thức | `frontend/src/components/StressTestView.tsx` | 273–274 | `<span ...>Hệ Số Phục Vụ Nợ (DSCR)</span>`<br>`Chuẩn: ≥ 1.5x` | Chuyển thành "Khả năng trả nợ an toàn" ở Chế độ Bình Dân; chỉ hiện DSCR ở Pro Mode. |
| **2** | Bảng Stress-test kịch bản ngân hàng | `frontend/src/components/StressTestView.tsx` | 375 & 126, 379 | `<th class="p-3 text-center">Hệ số DSCR</th>`<br>`DSCR < 1.0 cảnh báo dòng tiền...` | Ẩn toàn bộ bảng 7 cột xuống Pro Mode; Bình Dân chỉ hiển thị thẻ tóm tắt 1 dòng. |
| **3** | Thuật toán FCFDS & Lvay | `frontend/src/pages/PassportPage.tsx` | 724, 782–784 | `Bóc Tách Khả Năng Trả Nợ FCFDS`<br>`Dòng Tiền Tự Do FCFDS: ...` | Chuyển thành "Tiền lời thực tế sau chi tiêu gia đình" theo Bảng Micro-copy. |
| **4** | Đệm mùa vụ & Lvay | `frontend/src/pages/PassportPage.tsx` | 787–788, 792, 797 | `Đệm mùa vụ: -{(seasonalHaircut * 100).toFixed(0)}%`<br>`Hạn Mức An Toàn 12T (Lvay)` | Chuyển thành "Dự phòng mùa vắng khách" và "Số tiền ngân hàng có thể cho vay". |
| **5** | Dự báo ARIMA & Dải tin cậy | `frontend/src/pages/ForecastPage.tsx` | 265, 340, 415 | `Phân tích chuỗi thời gian`<br>`Khoảng tin cậy 95% [Cận dưới — Cận trên]` | Chuyển thành "Dự kiến doanh thu kỳ tới" và "Vùng dao động thu chi dự kiến". |
| **6** | Cây Merkle RFC 6962 & O(log N) | `frontend/src/components/AuditTrailModal.tsx` | 356, 518, 546, 610, 781 | `Cây Merkle RFC 6962` (dòng 356)<br>`Bật Cây Merkle RFC 6962...` (dòng 518)<br>`RFC 6962 Standard` (dòng 546)<br>`Prefix 0x00 (RFC 6962)` (dòng 610)<br>`O(log₂ N) = ... phép băm` (dòng 781) | Đổi nhãn thành "Dấu niêm phong số chống sửa đổi"; đưa công cụ duyệt cây và tiền tố băm `0x00` vào Chế độ Chuyên Gia. |
| **7** | Động cơ Đối soát Tam giác & Quy tắc Kiểm định | `frontend/src/components/CrossReferenceMatrix.tsx` & `frontend/src/components/AuditTrailModal.tsx` | 63 (CrossReferenceMatrix) & 838 (AuditTrailModal) | `Ma Trận Đối Soát Chéo 3 Bên` (CrossReferenceMatrix:63)<br>`Quy Tắc Đối Soát Triangulation Đã Chạy` (AuditTrailModal:838) | Đổi thành "Đối chiếu chéo 3 nguồn dữ liệu" ở Bình Dân. File CrossReferenceMatrix dài 296 dòng hiển thị ma trận; danh sách 4 tầng quy tắc đối soát nằm tại dòng 838 của AuditTrailModal, được mở khóa ở Pro Mode. |
| **8** | Cảnh báo Miễn trừ Benford | `frontend/src/components/CrossReferenceMatrix.tsx` | 278, 288–289 | `{... === 'RETAIL_EXEMPT' ? 'MIỄN TRỪ BENFORD' : ...}`<br>`Menu F&B giá cố định...` | Thay bằng nhãn xanh thân thiện: "Dòng tiền bán lẻ chuẩn mực, không có dấu hiệu bất thường". |
| **9** | Chỉ số Phân vị TSR & Boxplot | `frontend/src/components/CrossReferenceMatrix.tsx` | 186, 204, 207 | `Dải Giá Đơn Hàng (TSR)`<br>`(Median đơn)` | Đổi thành "Giá trị trung bình mỗi đơn hàng của quán". |
| **10**| XAI & SHAP Feature Attribution | `frontend/src/components/ExplainableAIPanel.tsx` | 116, 119, 209, 281 | `Giải Trình AI & Chẩn Đoán Gốc (XAI)`<br>`Trọng Số Đóng Góp (SHAP-Like)` | Chuyển thành "Lý do hệ thống cảnh báo khoản tiền này" và nhãn nút bấm "Tôi xác nhận khoản này". |
| **11**| Khử định danh Dữ liệu & K-Anonymity | `frontend/src/pages/ConsentPage.tsx` | 107 | `... và chuẩn K-Anonymity` | Đổi thành "Bảo vệ thông tin cá nhân ẩn danh". Báo cáo K-Anonymity chi tiết phục vụ Cổng Thuế (Tax Portal), loại bỏ khỏi Cổng HKD để tránh lỗi 403 Forbidden. |
| **12**| Xung đột tên hộ kinh doanh | `frontend/src/pages/PassportPage.tsx` vs `S1aPage.tsx` | 529 vs 276 | `Tạp Hóa Minh Anh` vs `Cà Phê Xanh` | Xóa bỏ toàn bộ literal string; kết nối chung vào `AuthProfileContext` từ API `/api/v1/auth/me`. |
| **13**| Hardcode chi phí sinh hoạt | `frontend/src/pages/PassportPage.tsx` | 295–297 | `familyAllowance = ... ?? 5_500_000` | Lấy trực tiếp từ API `/passport/repayment-estimate` backend trả về theo 4 vùng kinh tế. |
| **14**| Mock email ngân hàng ảo | `frontend/src/pages/ConsentPage.tsx` | 48–53 | `PARTNERS_FALLBACK = [...]` | Xóa bỏ mảng fallback client; kết nối API thực `/api/v1/consent/partners`. |
| **15**| Viện dẫn Thông tư 88 hết hiệu lực | `frontend/src/pages/S1aPage.tsx` | 346 | `... theo Thông tư 152/2025 & Thông tư 88/2021` | Xóa bỏ hoàn toàn cụm từ Thông tư 88/2021; chỉ viện dẫn Thông tư 152/2025/TT-BTC. |
| **16**| Khai báo khống RSA-4096 | `frontend/src/pages/PassportPage.tsx` | 1175, 1181 | `SHA-256 with RSA-4096` | Sửa thành "Mã băm toàn vẹn SHA-256 (FIPS 180-4) & Cây Merkle RFC 6962". |
| **17**| Mã chết ẩn giao diện web view | `frontend/src/pages/PassportPage.tsx` | 511 | `<div className="hidden" aria-hidden="true">` | Gỡ bỏ class `hidden`; tích hợp chế độ xem trực quan song song với bản in PDF. |
| **18**| Lỗi Dual Scrollbars & Tràn viewport | `frontend/src/pages/LoginPage.tsx`, `RegisterPage.tsx`, `index.css` | Toàn bộ tệp | Ambient glow tràn 100vw; thiếu `overflow-x: clip` | Đóng gói background trong container riêng `pointer-events-none`; thêm `overflow-x: clip` vào `index.css`. |
| **19**| 8 Demo Personas & 3 Segmented Tabs | `frontend/src/pages/LoginPage.tsx` | 60–120 | Tài khoản demo hardcode thiếu phân luồng | Chia 3 tab (HKD, Ngân hàng, Quản lý & Thuế); hiển thị đúng FHS 30 Cà Phê Xanh và hạn mức thực tế. |
| **20**| Khớp mật khẩu live & 4 nhóm ngành TT 40 | `frontend/src/pages/RegisterPage.tsx` | 40–180 | Thiếu confirmPassword, thiếu dropdown ngành | Bổ sung live confirm match, dropdown 4 nhóm ngành, radio ngưỡng 1 tỷ S1a/S2a, checkbox Explicit Opt-in. |
| **21**| Bộ kiểm thử tự động xác thực & bảo mật | `frontend/src/pages/__tests__/LoginPage.test.tsx` & `RegisterPage.test.tsx` | Toàn bộ 2 tệp | Chưa có unit test cho 2 trang xác thực | Bổ sung 15 automated tests (8 Login tests + 7 Register tests), pass 100%. |
| **22**| Bộ kiểm thử giao diện Sức khỏe & Chia sẻ | `frontend/src/pages/__tests__/HealthPage.test.tsx` & `ConsentPage.test.tsx` | Toàn bộ 2 tệp | Thiếu kiểm chuẩn Privacy Shield và Revocation | Bổ sung 15 automated tests (7 Health tests + 8 Consent tests), nâng tổng số frontend test lên 77/77 passed. |

### 8.2. Ma trận Đối soát Căn cứ Quy phạm Pháp luật Thực định Việt Nam 2026

| STT | Tên Văn bản Quy phạm Pháp luật | Số hiệu Văn bản | Ngày Ban hành | Ngày Hiệu lực | Cơ quan Ban hành | Nội hàm Quy chuẩn Áp dụng vào Đề án |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **1** | **Nghị quyết Phát triển Kinh tế Tư nhân** | **NQ số 198/2025/QH15** | 17/05/2025 | **01/01/2026** | Quốc hội | Khoản 6 Điều 10 xóa bỏ thuế khoán; Khoản 7 Điều 10 bãi bỏ lệ phí môn bài; Khoản 3 Điều 12 cấp phần mềm kế toán số miễn phí. |
| **2** | **Nghị định Quản lý Thuế Hộ Kinh Doanh** | **NĐ số 141/2026/NĐ-CP** (sửa đổi NĐ 68/2026/NĐ-CP) | 29/04/2026 | **01/01/2026** (Hồi tố) | Chính phủ | Nâng ngưỡng miễn thuế lên 01 tỷ đồng/năm; Bắt buộc dùng HĐĐT máy tính tiền cho hộ có doanh thu $> 1$ tỷ/năm. |
| **3** | **Chế độ Kế toán Hộ Kinh Doanh** | **Thông tư số 152/2025/TT-BTC** | 31/12/2025 | **01/01/2026** | Bộ Tài chính | Thay thế hoàn toàn Thông tư 88/2021/TT-BTC; Ban hành mẫu sổ doanh thu S1a-HKD (hộ $\le 1$ tỷ) và S2a-HKD (nộp theo %); Lưu trữ 5 năm. |
| **4** | **Luật Bảo vệ Dữ liệu Cá nhân** | **Luật số 91/2025/QH15** & **NĐ số 356/2025/NĐ-CP** | 26/06/2025 | **01/01/2026** | Quốc hội / Chính phủ | Kế thừa và nâng tầm Nghị định 13/2023/NĐ-CP; Bắt buộc Opt-in Consent tự nguyện, cấm tích sẵn; Quyền thu hồi tức thì; Khử định danh dữ liệu vĩ mô. |
| **5** | **Luật Các Tổ Chức Tín Dụng** | **Luật số 32/2024/QH15** | 18/01/2024 | **01/07/2024** | Quốc hội | Thay thế Luật 47/2010 (cấm nhầm số 47/2024); Điều 13 bảo mật thông tin; Điều 102 cấp tín dụng điện tử dựa trên dòng tiền giao dịch. |
| **6** | **Thông tư Open API Ngành Ngân Hàng** | **Thông tư số 64/2024/TT-NHNN** | 31/12/2024 | **01/03/2025** | Ngân hàng Nhà nước | Quy định bắt buộc Open API; Khóa cứng thời hạn ủy quyền chia sẻ dữ liệu tối đa $\le 180$ ngày; Tiêu chuẩn an toàn Cấp độ 3. |
| **7** | **Cơ chế Thử nghiệm Fintech Sandbox** | **NĐ số 94/2025/NĐ-CP** & **TT số 19/2026/TT-NHNN** | 29/04/2025 & 19/05/2026 | **01/07/2025** & **30/06/2026** | Chính phủ / NHNN | Cơ chế thử nghiệm giải pháp chấm điểm tín dụng số (Credit Scoring) và chia sẻ dữ liệu Open Banking cho HKD. |
| **8** | **Hóa đơn Điện tử & Máy tính tiền** | **NĐ số 123/2020/NĐ-CP** & **TT số 78/2021/TT-BTC** | 19/10/2020 & 17/09/2021 | **01/07/2022** | Chính phủ / BTC | Chuẩn hóa cấu trúc hóa đơn XML, chữ ký số X.509 và Mã của Cơ quan Thuế (MCCQT). HĐĐT máy tính tiền kết nối dữ liệu tự động. |
| **9** | **Luật Giao dịch Điện tử** | **Luật số 20/2023/QH15** | 22/06/2023 | **01/07/2024** | Quốc hội | Công nhận giá trị pháp lý của thông điệp dữ liệu điện tử, chứng thư điện tử và dấu vết kiểm toán số (Audit Trail). |
| **10**| **Thanh toán Không Dùng Tiền Mặt** | **Nghị định số 52/2024/NĐ-CP** | 15/05/2024 | **01/07/2024** | Chính phủ | Thay thế Nghị định 101/2012/NĐ-CP; Thiết lập hành lang pháp lý cho thanh toán mã QR VietQR và thanh toán di động. |

---

## 9. TỔNG KẾT & CAM KẾT CHẤT LƯỢNG KỸ THUẬT

Tài liệu Đặc tả Kỹ thuật & Thiết kế Trải nghiệm Người dùng Cổng Hộ Kinh Doanh BelieveLedger tổng hợp các giải pháp kỹ thuật và vận hành theo 4 trụ cột chính:

1. **Định vị nghiệp vụ cho Cơ sở kinh doanh**: Tập trung vào nghiệp vụ tại quầy của cơ sở kinh doanh, tách biệt rõ ràng với các phân hệ của Cổng Ngân hàng và Cổng Thuế. Chuyển đổi các thuật ngữ chuyên sâu sang ngôn ngữ hiển thị dễ hiểu, trực quan.
2. **Chuẩn hóa chuỗi trải nghiệm tiếp cận vốn**: Tích hợp mô-đun Gợi ý Gói vay Phù hợp (Smart Loan Matching) với 2 nhóm sản phẩm: tín chấp theo dòng tiền giao dịch và sản xuất kinh doanh có tài sản bảo đảm; tự động ước tính hạn mức an toàn dựa trên dòng tiền tự do FCFDS đã khấu trừ chi phí sinh hoạt gia đình 4 vùng kinh tế; công khai minh bạch điều kiện và thông tin pháp lý theo Luật Các tổ chức tín dụng số 32/2024/QH15.
3. **Tối ưu hóa công thái học giao diện**: Ứng dụng kiến trúc Server-Sent Events (SSE) kèm thông báo âm thanh và biểu ngữ giao dịch; tích hợp Chế độ ẩn số liệu bảo mật (`[👁️]`); chuẩn hóa kích thước nút bấm tối thiểu 48px; tối ưu bố cục 1 cột cuộn dọc trên thiết bị di động và chế độ tương phản cao.
4. **Bảo đảm độ tin cậy kỹ thuật & kiểm thử**: Bảo đảm tính tương thích ngược, không phát sinh thay đổi phá vỡ đối với hệ thống hiện hữu; toàn bộ 172/172 bài kiểm thử backend vượt qua thành công và frontend biên dịch không phát sinh lỗi; tuân thủ chuẩn mật mã SHA-256 (FIPS 180-4), cấu trúc Merkle Tree RFC 6962 cùng quy định pháp lý về bảo vệ dữ liệu cá nhân.

Tài liệu này đóng vai trò đặc tả kỹ thuật quy chuẩn, bảo đảm sự hài hòa giữa thói quen vận hành thực tế của cơ sở kinh doanh và tính chuẩn mực, an toàn của giải pháp tài chính số năm 2026.

---
*Tài liệu được lưu trữ chính thức tại*: `docs/DE_AN_TAI_THIET_KE_UIUX_CONG_HKD_2026.md`  
*Đơn vị phụ trách*: **Bộ phận Kỹ thuật & Trải nghiệm Người dùng BelieveLedger (2026)**
