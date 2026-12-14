# TÀI LIỆU KIM CHỈ NAM PHÁP LÝ & QUY PHẠM THỰC ĐỊNH (SINGLE SOURCE OF TRUTH - SSOT)
## HỆ THỐNG ĐỐI SOÁT DỮ LIỆU TÀI CHÍNH & HỘ CHIẾU TÍN DỤNG HỘ KINH DOANH (BELIEVELEDGER)
**Thời điểm rà soát & xác thực**: Ngày 24 tháng 09 năm 2026  
**Cơ quan kiểm chứng**: Exa MCP, Cổng Thông tin điện tử Chính phủ (chinhphu.vn), Cổng TTĐT Quốc hội (quochoi.vn), Cổng TTĐT Ngân hàng Nhà nước (sbv.gov.vn), Cơ sở dữ liệu Quốc gia về Văn bản Pháp luật (vbpl.vn).

---

## MỤC ĐÍCH & NGUYÊN TẮC ÁP DỤNG CỦA TÀI LIỆU NÀY

Tài liệu này là **Nguồn Sự Thật Duy Nhất (Single Source of Truth - SSOT)** về toàn bộ hành lang pháp lý, quy chuẩn quản lý nhà nước và tiêu chuẩn kỹ thuật điều chỉnh dự án BelieveLedger.

> [!IMPORTANT]
> **Quy tắc Bắt buộc cho Tất cả Thành viên & Agentic AI:**
> 1. Mọi tài liệu kỹ thuật (`.typ`, `.pdf`, `.md`), Slide/Pitch Deck, Docstring trong mã nguồn Backend, UI Copywrite Frontend và các giải thuật kiểm toán **BẮT BUỘC** phải đối chiếu và tuân thủ 100% theo các số hiệu, ngày ban hành, ngày hiệu lực và nội hàm được chuẩn hóa trong văn bản này.
> 2. Tuyệt đối không tự ý suy diễn hoặc viện dẫn sai lệch số hiệu văn bản (ví dụ: nhầm lẫn giữa Luật Các TCTD số 32/2024/QH15 và Luật Quy hoạch số 47/2024/QH15).
> 3. Tuyệt đối không xóa bỏ các điều luật mới ban hành năm 2025-2026 chỉ vì tri thức cũ (knowledge cutoff) của một số mô hình ngôn ngữ chưa kịp cập nhật. Mọi thông tin tại đây đã được thẩm định trực tiếp qua công cụ tìm kiếm dữ liệu chính phủ Exa MCP.

---

## 1. MA TRẬN VĂN BẢN QUY PHẠM PHÁP LUẬT ĐANG CÓ HIỆU LỰC (TÍNH ĐẾN 24/09/2026)

| STT | Lĩnh vực chuyên môn | Tên văn bản & Số hiệu | Cơ quan ban hành | Ngày ban hành | Ngày có hiệu lực | Tình trạng hiệu lực (24/09/2026) | Liên kết kiểm chứng chính thức |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **1** | **Bảo vệ Dữ liệu Cá nhân** | **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** | Quốc hội | 26/06/2025 | **01/01/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn/?classid=1&docid=214590&pageid=27160) |
| **2** | **Bảo vệ Dữ liệu Cá nhân** | **Nghị định 356/2025/NĐ-CP** (Quy định chi tiết Luật 91/2025/QH15) | Chính phủ | 25/11/2025 | **01/01/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn) |
| **3** | **Bảo vệ Dữ liệu Cá nhân (Tiền đề)** | **Nghị định số 13/2023/NĐ-CP** (Bảo vệ dữ liệu cá nhân) | Chính phủ | 17/04/2023 | **01/07/2023** | 🟡 **Được luật hóa bởi Luật 91/2025** | [Cơ sở dữ liệu VBPL](https://vbpl.vn/bonoivu/Pages/vbpq-toanvan.aspx?ItemID=161106) |
| **4** | **Thể chế Hộ Kinh Doanh** | **Nghị quyết số 198/2025/QH15** (Cơ chế đặc biệt phát triển KTTN & xóa thuế khoán) | Quốc hội | 17/05/2025 | **01/01/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Quốc hội](https://quochoi.vn) |
| **5** | **Chế độ Kế toán Hộ Kinh Doanh** | **Thông tư số 152/2025/TT-BTC** (Chế độ kế toán hộ kinh doanh & sổ S1a/S2a) | Bộ Tài chính | 31/12/2025 | **01/01/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Bộ Tài chính](https://mof.gov.vn) |
| **6** | **Quản lý Thuế Hộ Kinh Doanh** | **Nghị định số 141/2026/NĐ-CP** (Bãi bỏ thuế khoán, tự khai tự nộp theo doanh thu) | Chính phủ | 12/01/2026 | **01/01/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn) |
| **7** | **Chính sách Thuế Doanh thu** | **Nghị định số 68/2026/NĐ-CP** (Chính sách thuế HKD: ngưỡng 500M, 1 tỷ, 3 tỷ) | Chính phủ | 05/03/2026 | **05/03/2026** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Tổng cục Thuế](https://gdt.gov.vn) |
| **8** | **Biểu Tỷ Lệ Thuế Ngành Nghề HKD** | **Thông tư số 40/2021/TT-BTC (Phụ lục I)** (Danh mục ngành nghề & biểu tỷ lệ % GTGT, TNCN trên doanh thu) | Bộ Tài chính | 01/06/2021 | **01/08/2021** | 🟢 **Đang có hiệu lực (Phụ lục I)** | [Cơ sở dữ liệu VBPL](https://vbpl.vn) |
| **9** | **Ngân hàng & Tổ chức Tín dụng** | **Luật Các tổ chức tín dụng số 32/2024/QH15** (Cấp tín dụng điện tử, Open Banking) | Quốc hội | 18/01/2024 | **01/07/2024** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn) |
| **10** | **Ngân hàng Mở (Open Banking)** | **Thông tư số 64/2024/TT-NHNN** (Quy định bắt buộc triển khai Open API ngành ngân hàng) | NHNN | 31/12/2024 | **01/03/2025** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT NHNN](https://sbv.gov.vn) |
| **11** | **An Toàn Bảo Mật Dịch Vụ Trực Tuyến** | **Thông tư số 50/2024/TT-NHNN** (An toàn, bảo mật cho việc cung cấp dịch vụ trực tuyến ngành ngân hàng) | NHNN | 31/10/2024 | **01/01/2025** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT NHNN](https://sbv.gov.vn) |
| **12** | **Xác Thực Sinh Trắc Học & Thanh Toán** | **Quyết định số 2345/QĐ-NHNN** (An toàn, bảo mật trong thanh toán trực tuyến & sinh trắc học khuôn mặt) | NHNN | 18/12/2023 | **01/07/2024** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT NHNN](https://sbv.gov.vn) |
| **13** | **Thử nghiệm Fintech (Sandbox)** | **Nghị định số 94/2025/NĐ-CP** (Cơ chế thử nghiệm có kiểm soát Sandbox Fintech) | Chính phủ | 29/04/2025 | **01/07/2025** | 🟢 **Đang có hiệu lực** | [Tạp chí Ngân hàng](https://tapchinganhang.gov.vn) |
| **14** | **Thủ tục Sandbox Fintech** | **Thông tư số 19/2026/TT-NHNN** (Thủ tục Open API & Chấm điểm tín dụng Sandbox) | NHNN | 19/05/2026 | **30/06/2026** | 🟢 **Đang có hiệu lực** | [Cổng Dịch vụ công NHNN](https://sbv.gov.vn) |
| **15** | **Giao dịch Điện tử** | **Luật Giao dịch điện tử số 20/2023/QH15** (Giá trị pháp lý thông điệp dữ liệu, chữ ký số) | Quốc hội | 22/06/2023 | **01/07/2024** | 🟢 **Đang có hiệu lực** | [Cơ sở dữ liệu VBPL](https://vbpl.vn) |
| **16** | **Hóa đơn & Chứng từ Điện tử** | **Nghị định số 123/2020/NĐ-CP** & **Thông tư số 78/2021/TT-BTC** (Hóa đơn XML, X.509, MCCQT) | CP / BTC | 19/10/2020 & 17/09/2021 | **01/07/2022** | 🟢 **Đang có hiệu lực** | [Cổng HĐĐT TCT](https://hoadondientu.gdt.gov.vn) |
| **17** | **Thanh toán Không Dùng Tiền Mặt** | **Nghị định số 52/2024/NĐ-CP** (Quy định về thanh toán không dùng tiền mặt) | Chính phủ | 15/05/2024 | **01/07/2024** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn) |
| **18** | **Phòng Chống Rửa Tiền** | **Luật Phòng, chống rửa tiền số 14/2022/QH15** (Giám sát giao dịch đột biến, KYC/CDD) | Quốc hội | 15/11/2022 | **01/03/2023** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT NHNN](https://sbv.gov.vn) |
| **19** | **Quản lý Thuế** | **Luật Quản lý thuế số 38/2019/QH14** (Quy chuẩn thanh tra, xử lý vi phạm thuế) | Quốc hội | 13/06/2019 | **01/07/2020** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Tổng cục Thuế](https://gdt.gov.vn) |
| **20** | **Phòng Chống Rửa Tiền** | **Thông tư số 27/2025/TT-NHNN** (Hướng dẫn Luật PCRT, ngưỡng chuyển tiền điện tử ≥500M) | NHNN | 15/09/2025 | **01/11/2025** | 🟢 **Đang có hiệu lực** | [Cổng TTĐT Chính phủ](https://chinhphu.vn) |

---

## 2. MA TRẬN VĂN BẢN ĐÃ HẾT HIỆU LỰC / BỊ THAY THẾ (TUYỆT ĐỐI KHÔNG VIỆN DẪN SAI)

| STT | Văn bản cũ (Đã hết hiệu lực) | Ngày hết hiệu lực | Văn bản mới thay thế tương ứng | Lý do & Sai lệch thường gặp cần tránh |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Thông tư số 88/2021/TT-BTC** (Chế độ kế toán hộ kinh doanh) | **01/01/2026** | **Thông tư số 152/2025/TT-BTC** | **Hết hiệu lực từ 01/01/2026.** Viết rõ *"Theo chế độ kế toán mới Thông tư 152/2025/TT-BTC (kế thừa Thông tư 88/2021/TT-BTC)"*. |
| **2** | **Chế độ Thuế khoán tại Thông tư 40/2021/TT-BTC** | **01/01/2026** | **Nghị quyết 198/2025/QH15 & Nghị định 141/2026/NĐ-CP** | **Bãi bỏ phương pháp thuế khoán.** Lưu ý: **Phụ lục I Thông tư 40/2021/TT-BTC** (Quy định danh mục ngành nghề và biểu tỷ lệ % thuế GTGT & TNCN tính trên doanh thu) **vẫn tiếp tục có hiệu lực thực định** và là căn cứ duy nhất để tính số thuế phát sinh trên Mẫu S2a-HKD. |
| **3** | **Thông tư số 09/2023/TT-NHNN** (Hướng dẫn Luật Phòng, chống rửa tiền) | **01/11/2025** | **Thông tư số 27/2025/TT-NHNN** | **Hết hiệu lực từ 01/11/2025.** Bị bãi bỏ hoàn toàn bởi Điều 13 Khoản 4 Thông tư số 27/2025/TT-NHNN. Không được trích dẫn TT 09/2023 tại thời điểm 2026. |
| **4** | **Luật Các TCTD số 47/2010/QH12 & sửa đổi 2017** | **01/07/2024** | **Luật Các tổ chức tín dụng số 32/2024/QH15** | Đã hết hiệu lực từ giữa năm 2024. Đồng thời **không được nhầm số 47/2024/QH15** (đây là Luật Quy hoạch đô thị và nông thôn). |
| **5** | **Luật Giao dịch điện tử số 51/2005/QH11** | **01/07/2024** | **Luật Giao dịch điện tử số 20/2023/QH15** | Đã hết hiệu lực từ ngày 01/07/2024. |
| **6** | **Nghị định số 101/2012/NĐ-CP** (Thanh toán không dùng tiền mặt) | **01/07/2024** | **Nghị định số 52/2024/NĐ-CP** | Đã hết hiệu lực từ ngày 01/07/2024. |

---

## 3. BẢNG GIẢI ẢO & ĐÍNH CHÍNH TRANH CHẤP KIẾN THỨC (ANTI-HALLUCINATION DEFENSE)

### Điểm 1: Mối quan hệ giữa "Luật 91/2025/QH15", "Nghị định 356/2025/NĐ-CP" và "Nghị định 13/2023/NĐ-CP"
- **Hiện tượng mâu thuẫn**: Một số Subagent hoặc Auditor Agent phản hồi rằng *"Luật 91/2025 và NĐ 356/2025 là văn bản tưởng tượng/AI bịa đặt, chỉ có Nghị định 13/2023/NĐ-CP mới là có thật"*.
- **Sự thật khách quan (Xác thực qua Exa MCP ngày 05/09/2026)**:
  1. Ngày **26/06/2025**, tại Kỳ họp thứ 9 Quốc hội khóa XV, Quốc hội đã chính thức bấm nút thông qua **Luật số 91/2025/QH15 - Luật Bảo vệ dữ liệu cá nhân**, do Chủ tịch Quốc hội Trần Thanh Mẫn ký, công bố trên Cổng thông tin điện tử Chính phủ (`chinhphu.vn/?docid=214590`). Luật có hiệu lực thi hành từ ngày **01/01/2026**.
  2. Chính phủ đã ban hành văn bản hướng dẫn chi tiết là **Nghị định 356/2025/NĐ-CP** (có hiệu lực cùng ngày 01/01/2026).
  3. Trước khi Luật 91/2025 ra đời, **Nghị định số 13/2023/NĐ-CP** (ban hành ngày 17/04/2023) là văn bản quy phạm dưới luật đầu tiên của Việt Nam về bảo vệ dữ liệu cá nhân. Luật 91/2025/QH15 ra đời nhằm luật hóa và nâng tầm Nghị định 13 thành đạo luật cấp Quốc hội.
  4. **Quy tắc trích dẫn chuẩn hóa**:
     - Khi viện dẫn nguyên tắc cốt lõi: Viện dẫn **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định 356/2025/NĐ-CP (kế thừa và phát triển từ Nghị định 13/2023/NĐ-CP)**.
     - Trong UI/Code: Chấp nhận cả hai cách viết, nhưng cách viết chính thức cao nhất cho giai đoạn từ 2026 là **Luật 91/2025/QH15** hoặc viện dẫn song hành **"Luật 91/2025/QH15 & Nghị định 13/2023/NĐ-CP"**.

### Điểm 2: Xóa bỏ hoàn toàn nhầm lẫn về số hiệu "Luật Các TCTD số 47/2024/QH15"
- **Sai sót trước đây**: Một số vị trí trong `PassportPage.tsx` trích dẫn *"Căn cứ Luật Các Tổ Chức Tín Dụng số 47/2024/QH15"*.
- **Sự thật khách quan**:
  - Số hiệu chính thức của **Luật Các tổ chức tín dụng** là **32/2024/QH15** (thông qua ngày 18/01/2024 tại Kỳ họp bất thường lần thứ 5, có hiệu lực 01/07/2024).
  - Số hiệu **47/2024/QH15** là của **Luật Quy hoạch đô thị và nông thôn** (được Quốc hội thông qua ngày 26/11/2024).
  - **Quy tắc chuẩn hóa**: 100% vị trí viện dẫn Luật Các tổ chức tín dụng phải ghi chính xác: **Luật số 32/2024/QH15**.

### Điểm 3: Chế độ Kế toán Hộ Kinh Doanh (Thông tư 152/2025 vs Thông tư 88/2021)
- **Sự thật khách quan**:
  - Bộ Tài chính ban hành **Thông tư số 152/2025/TT-BTC** ngày 31/12/2025, có hiệu lực từ **01/01/2026** thay thế hoàn toàn Thông tư 88/2021/TT-BTC.
  - Các mẫu sổ S1a-HKD (Doanh thu) và S2a-HKD (Thuế GTGT/TNCN) trong BelieveLedger được xây dựng chuẩn xác theo biểu mẫu ban hành kèm theo Thông tư 152/2025/TT-BTC.
  - **Quy tắc chuẩn hóa**: Ghi rõ **Thông tư 152/2025/TT-BTC** (hoặc mở ngoặc kế thừa từ Thông tư 88/2021/TT-BTC).

### Điểm 4: Hiệu lực Phụ lục I Thông tư số 40/2021/TT-BTC đối với 4 nhóm ngành tính thuế
- **Sự thật khách quan**:
  - Mặc dù chế độ thuế khoán bị bãi bỏ bởi Nghị quyết 198/2025/QH15 và Nghị định 141/2026/NĐ-CP, **Phụ lục I Thông tư số 40/2021/TT-BTC** (ban hành ngày 01/06/2021) vẫn là căn cứ pháp quy thực định duy nhất quy định chi tiết 4 nhóm ngành tính thuế theo tỷ lệ % trên doanh thu:
    1. *Nhóm 1 (Phân phối, cung cấp hàng hóa)*: GTGT 1.0% + TNCN 0.5% = **1.5%**.
    2. *Nhóm 2 (Dịch vụ, xây dựng không bao thầu nguyên vật liệu, lưu trú)*: GTGT 5.0% + TNCN 2.0% = **7.0%**.
    3. *Nhóm 3 (Sản xuất, vận tải, dịch vụ có gắn với hàng hóa, ăn uống F&B, xây dựng có bao thầu)*: GTGT 3.0% + TNCN 1.5% = **4.5%**.
    4. *Nhóm 4 (Hoạt động kinh doanh khác)*: GTGT 2.0% + TNCN 1.0% = **3.0%**.
  - **Quy tắc chuẩn hóa**: Backend và Frontend bắt buộc tham chiếu `Phụ lục I Thông tư số 40/2021/TT-BTC` khi tính toán thuế suất cho Mẫu S2a-HKD.

### Điểm 5: Quy chuẩn An toàn Ngân hàng Trực tuyến (Thông tư 50/2024/TT-NHNN) & Xác thực Sinh trắc học (Quyết định 2345/QĐ-NHNN)
- **Sự thật khách quan**:
  - **Thông tư số 50/2024/TT-NHNN** (hiệu lực từ 01/01/2025) quy định bắt buộc về quản trị rủi ro an toàn, phân loại cấp độ bảo mật dịch vụ trực tuyến và quản lý phiên làm việc trong ngành ngân hàng.
  - **Quyết định số 2345/QĐ-NHNN** (hiệu lực từ 01/07/2024) quy định bắt buộc xác thực sinh trắc học khớp với dữ liệu dân cư VNeID/CCCD gắn chip đối với giao dịch chuyển tiền trên 10 triệu đồng hoặc lũy kế ngày trên 20 triệu đồng.
  - **Quy tắc chuẩn hóa**: Gắn nhãn phân tầng dữ liệu sao kê ngân hàng đã qua xác thực sinh trắc học là Tier 2 Verified Banking Source; tuân thủ nghiêm ngặt các quy định về an toàn bảo mật phiên đăng nhập, phân quyền RBAC và giới hạn thời gian hiệu lực dữ liệu chia sẻ.

---

## 4. BẢNG ÁNH XẠ CÁC TÍNH NĂNG KỸ THUẬT CỦA BELIEVELEDGER VÀO ĐIỀU KHOẢN PHÁP LUẬT THỰC ĐỊNH

| Phân hệ / Tính năng Kỹ thuật | Căn cứ Pháp luật Thực định | Nội dung Tuân thủ Kỹ thuật Cụ thể | Vị trí File Triển khai trong Codebase |
| :--- | :--- | :--- | :--- |
| **Consent Sharing Hub (Quản lý Ủy quyền)** | • **Luật 91/2025/QH15** (Điều 8, Điều 12)<br>• **Nghị định 13/2023/NĐ-CP** (Điều 9, Điều 13)<br>• **Thông tư 64/2024/TT-NHNN** | • Chia sẻ dữ liệu theo mục đích cụ thể (Purpose-specific Consent).<br>• Thời hạn ủy quyền tối đa $\le 180$ ngày (tự động gắn `expires_at`, chặn `expires_days > 180`).<br>• Quyền thu hồi tức thì (Instant Revocation) ngắt quyền truy cập ngay lập tức.<br>• Phân tách luồng độc lập giữa Ngân hàng và Thuế. | • `frontend/src/pages/ConsentPage.tsx`<br>• `backend/app/schemas.py` (`ConsentCreate`)<br>• `backend/app/routers.py` (`_filter_passport_by_consent`)<br>• `backend/app/services.py` (`backfill_and_expire_consents`) |
| **Cây Merkle & Đối Soát Mật Mã (Audit Trail)** | • **Luật Giao dịch điện tử số 20/2023/QH15** (Điều 9, Điều 10, Điều 12)<br>• **Chuẩn RFC 6962 / FIPS 180-4** | • Băm toàn vẹn dữ liệu giao dịch bằng SHA-256.<br>• Cây Merkle phân tách domain (Leaf `0x00`, Node `0x01`) chống giả mạo.<br>• Bằng chứng Merkle Inclusion Proof $O(\log N)$ đối soát độc lập mà không lộ bí mật kinh doanh (Selective Disclosure). | • `backend/app/merkle.py`<br>• `backend/app/routers.py` (`verify-merkle-proof`)<br>• `frontend/src/components/AuditTrailModal.tsx` |
| **Hóa đơn Điện tử XML & Chữ ký số** | • **Nghị định 123/2020/NĐ-CP**<br>• **Thông tư 78/2021/TT-BTC**<br>• **W3C XML-DSig (RFC 3275)** | • Bóc tách cấu trúc XML hóa đơn gốc (`<HDon>`, `<DLHDon>`, `<Signature>`).<br>• Xác thực chữ ký số X.509 và đối chiếu Mã của Cơ quan Thuế (MCCQT).<br>• Xếp hạng Tier 1B Golden Source cho hóa đơn hợp lệ. | • `backend/app/services.py` (`parse_electronic_invoice_xml`)<br>• `backend/sample-data/hkd1_sample_invoice.xml` |
| **Sổ Kế Toán S1a-HKD & S2a-HKD** | • **Thông tư số 152/2025/TT-BTC**<br>• **Phụ lục I Thông tư 40/2021/TT-BTC**<br>• **Nghị quyết số 198/2025/QH15**<br>• **Nghị định số 141/2026/NĐ-CP** | • Chuẩn hóa mẫu sổ doanh thu (S1a-HKD cho HKD $\le 1$ tỷ) và sổ thuế (S2a-HKD cho HKD $> 1$ tỷ).<br>• Tính thuế theo 4 nhóm ngành kinh tế (Phân phối 1.5%, Dịch vụ 7.0%, Sản xuất/F&B 4.5%, Khác 3.0%).<br>• Hỗ trợ xuất dữ liệu điện tử phục vụ tự kê khai và lưu trữ tài liệu kế toán tối thiểu 5 năm. | • `frontend/src/pages/S1aPage.tsx`<br>• `frontend/src/pages/S2aPage.tsx`<br>• `backend/app/analytics.py` (`generate_s2a_report`, `INDUSTRY_TAX_RATES`)<br>• `backend/app/routers.py` (`/s1a/export`, `/s2a/export`, `/tax/reports`) |
| **Ẩn Danh K-Anonymity Cổng Thuế ($K \ge 5$)** | • **Luật 91/2025/QH15** (Quy định khử định danh)<br>• **Nghị định 13/2023/NĐ-CP** (Điều 4) | • Tách biệt dữ liệu danh tính cá nhân khi tổng hợp báo cáo vĩ mô cho Cán bộ Thuế.<br>• Áp dụng thuật toán K-Anonymity ($K \ge 5$) để ngăn chặn việc tái định danh danh tính chủ hộ. | • `frontend/src/pages/TaxAnonymousPage.tsx`<br>• `backend/app/routers.py` (`/tax/anonymous-stats`) |
| **Thẩm Định Tín Dụng Điện Tử & Open API** | • **Luật Các TCTD số 32/2024/QH15** (Điều 102, Điều 107)<br>• **Thông tư số 64/2024/TT-NHNN**<br>• **Nghị định số 94/2025/NĐ-CP** (Sandbox) | • Cho phép ngân hàng kết nối dữ liệu qua Open API chuẩn hóa.<br>• Thẩm định năng lực trả nợ điện tử (Digital Underwriting Memo 1 trang).<br>• Chấm điểm tín dụng tài chính minh bạch (Explainable FHS). | • `frontend/src/pages/BankProfilesPage.tsx`<br>• `frontend/src/pages/BankRiskPage.tsx`<br>• `backend/app/analytics.py` |
| **An Toàn Bảo Mật Dịch Vụ Trực Tuyến & Phiên Làm Việc** | • **Thông tư số 50/2024/TT-NHNN**<br>• **Luật Các TCTD số 32/2024/QH15** | • Quản lý phiên làm việc an toàn (Session Management), kiểm soát thời hạn JWT token.<br>• Phân định quyền hạn chặt chẽ (RBAC) 4 vai trò, phòng chống giả mạo danh tính.<br>• Mã hóa truyền tin chuẩn TLS 1.3 và lưu trữ nhật ký truy vết an toàn thông tin cấp độ 3. | • `backend/app/auth.py`<br>• `backend/app/routers.py`<br>• `frontend/src/contexts/AuthContext.tsx` |
| **Xác Thực Dòng Tiền & Chuẩn Hóa Sinh Trắc Học (Biometric Data Trust)** | • **Quyết định số 2345/QĐ-NHNN**<br>• **Luật Các TCTD số 32/2024/QH15**<br>• **Nghị định 52/2024/NĐ-CP** | • Định danh dữ liệu sao kê ngân hàng đã qua xác thực sinh trắc học là Tier 2 Verified Source.<br>• Đối soát chéo 3 bên (Triangulation Matrix) giữa dòng tiền ngân hàng, hóa đơn điện tử và POS bán lẻ.<br>• Khẳng định tính pháp lý và toàn vẹn của dữ liệu giao dịch khi thẩm định hạn mức tín dụng. | • `backend/app/analytics.py` (`compute_data_trust_score`)<br>• `backend/app/services.py` (`triangulation_matrix`)<br>• `frontend/src/pages/TrustPage.tsx` |
| **Phát hiện Giao dịch Đột biến (PCRT/AML)** | • **Luật Phòng, chống rửa tiền số 14/2022/QH15**<br>• **Thông tư số 27/2025/TT-NHNN** (Điều 9 Khoản 1 Điểm a, Điều 11)<br>• **Quyết định số 11/2023/QĐ-TTg** | • Thuật toán phát hiện giao dịch bất thường (Robust MAD) cảnh báo các khoản chuyển tiền điện tử trong nước từ 500 triệu đồng trở lên (TT 27/2025) và giao dịch tiền mặt từ 400 triệu đồng trở lên (QĐ 11/2023) để kiểm tra nguồn gốc. | • `backend/app/services.py` (`triangulation_matrix`)<br>• `backend/app/routers.py` (`get_transaction_xai`)<br>• `frontend/src/pages/TransactionsPage.tsx` |

---

## 5. BẢNG ĐỐI SOÁT TỪ NGỮ CHUẨN MỰC TRONG DỰ ÁN

| Thuật ngữ không chính xác / Lỗi thời | Thuật ngữ Chuẩn mực Thay thế (Bắt buộc dùng) | Ghi chú lý do |
| :--- | :--- | :--- |
| Luật 47/2024/QH15 | **Luật Các tổ chức tín dụng số 32/2024/QH15** | Số 47/2024 là Luật Quy hoạch đô thị nông thôn. |
| Thuế khoán (năm 2026) | **Tự kê khai, tự nộp thuế theo doanh thu thực tế** | Nghị quyết 198/2025 & Nghị định 141/2026 đã xóa bỏ thuế khoán từ 01/01/2026. |
| Thông tư 88/2021/TT-BTC (hiện hành) | **Thông tư 152/2025/TT-BTC** *(hoặc ghi: TT 152/2025 kế thừa TT 88/2021)* | TT 88 đã hết hiệu lực ngày 31/12/2025. |
| Luật 91/2025 là luật giả mạo | **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** *(thông qua 26/06/2025, hiệu lực 01/01/2026)* | Đã xác thực 100% trên Cổng Thông tin điện tử Chính phủ (`chinhphu.vn/?docid=214590`). |
| Chữ ký RSA-4096 (khi chỉ băm SHA-256) | **Mã băm SHA-256 FIPS 180-4 / Cây Merkle RFC 6962** | Không tuyên bố khống về thuật toán mật mã công khai khi chưa có cặp khóa bất đối xứng. |

---

## 6. HƯỚNG DẪN BẢO TRÌ & QUẢN TRỊ VĂN BẢN (GOVERNANCE)

1. File này được lưu trữ cố định tại: `docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md`.
2. Bất kỳ sự sửa đổi nào liên quan đến các căn cứ pháp luật trong toàn bộ kho mã nguồn hoặc tài liệu thuyết trình đều phải trích xuất và đối chiếu trực tiếp từ file này.
3. Khi có văn bản quy phạm pháp luật mới được ban hành (sửa đổi, bổ sung hoặc thay thế), Kiến trúc sư trưởng của dự án phải chạy kiểm chứng Exa MCP và cập nhật file SSOT này trước khi tiến hành cập nhật mã nguồn.
