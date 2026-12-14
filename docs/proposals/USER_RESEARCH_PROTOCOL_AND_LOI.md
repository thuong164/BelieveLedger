# KHUNG NGHIÊN CỨU THỰC ĐỊA & MẪU THƯ QUAN TÂM HỢP TÁC (LOI)
## DỰ ÁN BELIEVELEDGER (SOTINAI) — VÒNG 3 ATTACKER 2026

- **Mã tài liệu**: `USER-RESEARCH-PROTOCOL-LOI-V1`
- **Thời gian thực hiện dự kiến**: 27/08/2026 – 02/09/2026
- **Mục tiêu**: Thu thập dữ liệu thực tế, kiểm chứng tính khả thi của giao diện (Micro-copy), quy trình bóc tách S1a/S2a và nhu cầu thẩm định tín dụng từ 3 nhóm đối tượng.

---

## PHẦN 1: BỘ CÂU HỎI PHỎNG VẤN CHUYÊN SÂU (USER RESEARCH PROTOCOL)

### 1. Nhóm Hộ Kinh Doanh Cá Thể (15 Đối tượng: 6 F&B, 5 Tạp hóa/Bán lẻ, 4 TMĐT)
1. **Thói quen ghi chép & Công nghệ:**
   - *Anh/chị đang theo dõi doanh thu và chi phí hàng ngày bằng cách nào (sổ tay, app ngân hàng, Zalo, hay phần mềm bán hàng POS)?*
   - *Tỷ lệ nhận tiền chuyển khoản (VietQR) và tiền mặt tại quán/cửa hàng hiện tại là bao nhiêu %?*
2. **Nỗi đau về Thuế & Pháp lý 2026:**
   - *Anh/chị đã nắm được thông tin bãi bỏ thuế khoán từ ngày 01/01/2026 (Nghị quyết 198) và ngưỡng không chịu thuế 1 tỷ đồng/năm (Nghị định 141) chưa?*
   - *Điều khiến anh/chị lo lắng nhất khi chuyển sang tự kê khai sổ sách là gì (sợ bị phạt, sợ tính toán phức tạp, hay sợ lộ bí mật kinh doanh)?*
3. **Nhu cầu Vay vốn & Trải nghiệm Giao diện:**
   - *Khi cần vay vốn 100 – 300 triệu đồng để mở rộng kinh doanh, rào cản lớn nhất anh/chị gặp phải với ngân hàng là gì?*
   - *Khi nhìn vào màn hình Tổng quan của BelieveLedger, các từ ngữ như "Tình hình thu chi", "Khả năng trả nợ hàng tháng", "Dấu mộc điện tử chống sửa đổi" có dễ hiểu hơn các thuật ngữ kỹ thuật không?*

---

### 2. Nhóm Cán Bộ Tín Dụng & Thẩm Định Ngân Hàng (3 Cán bộ: Vietcombank, BIDV, VPBank)
1. **Quy trình Thẩm định Hiện tại:**
   - *Thời gian trung bình để bóc tách 6–12 tháng sao kê tài khoản cá nhân của một chủ hộ kinh doanh mất bao lâu?*
   - *Những dấu hiệu bất thường nào (Red Flags) thường khiến anh/chị nghi ngờ hồ sơ doanh thu POS/Excel bị kê khống?*
2. **Đánh giá Báo cáo Thẩm định 1 Trang (1-Page Executive Underwriting Memo):**
   - *Bản tóm tắt 1 trang với hệ thống Đèn giao thông (🟢 Duyệt / 🟡 Thẩm tra / 🔴 Từ chối) và ma trận đối soát 3 bên có giúp rút ngắn thời gian sơ duyệt hồ sơ xuống dưới 30 phút không?*
   - *Thanh trượt Stress-Test mô phỏng sụt giảm doanh thu (-10%, -25%, -40%) kèm hệ số DSCR có đáp ứng đúng chuẩn báo cáo nội bộ của Khối Quản trị Rủi ro không?*

---

### 3. Nhóm Đại Lý Thuế & Kế Toán Dịch Vụ (2 Đơn vị Quản lý 50–150 HKD)
1. **Năng suất & Điểm nghẽn:**
   - *Hiện tại 1 nhân viên kế toán phụ trách tối đa được bao nhiêu hộ kinh doanh? Điểm nghẽn tốn nhiều thời gian nhất là gì?*
   - *Việc bóc tách các dòng tiền không phải doanh thu (chuyển khoản nội bộ, rút tiết kiệm, vay cá nhân) chiếm bao nhiêu % thời gian xử lý sao kê?*
2. **Sẵn sàng Trả tiền (Willingness to Pay):**
   - *Nếu phần mềm tự động phân loại sao kê ngân hàng và xuất file S1a/S2a chuẩn Thông tư 152/2025/TT-BTC giúp tăng năng suất kế toán viên lên gấp 3–4 lần, mức phí 45.000 – 60.000 đ/hộ/tháng có phù hợp với ngân sách của đại lý không?*

---

## PHẦN 2: QUY TRÌNH DOUBLE-LABEL 100 GIAO DỊCH (COHEN'S KAPPA PROTOCOL)

Nhằm đảm bảo tính khách quan và khoa học của thuật toán phân loại tự động:
1. **Mẫu dữ liệu:** Chọn ngẫu nhiên 100 giao dịch hỗn hợp từ tập dữ liệu sao kê ngân hàng Vietcombank và POS KiotViet (chứa cả doanh thu, chi phí nguyên liệu, tiền thuê nhà, và chuyển khoản nội bộ phi doanh thu).
2. **Quy trình gán nhãn độc lập:**
   - **Người gán nhãn A (Coder A):** Thành viên phụ trách khoa học dữ liệu của đội BelieveLedger.
   - **Người gán nhãn B (Coder B):** Kế toán viên dịch vụ độc lập có chứng chỉ hành nghề.
   - Cả hai người gán nhãn độc lập theo bảng danh mục 10 loại thu chi chuẩn Thông tư 152 mà không trao đổi với nhau.
3. **Chỉ số đo lường:** Tính toán hệ số đồng thuận liên đánh giá (Inter-Rater Agreement) qua **Cohen's Kappa ($\kappa$)**:
   $$\kappa = \frac{P_o - P_e}{1 - P_e}$$
   *Tiêu chuẩn nghiệm thu:* Đạt $\kappa \ge 0.75$ (Mức đồng thuận xuất sắc - Substantial Agreement). Kết quả tính toán sẽ được đính kèm vào Phụ lục Báo cáo V3.

---

## PHẦN 3: MẪU THƯ BÀY TỎ QUAN TÂM HỢP TÁC (LETTER OF INTENT - LOI)

```text
CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
---***---

THƯ BÀY TỎ QUAN TÂM VÀ HỢP TÁC THỬ NGHIỆM
(Letter of Intent - LOI)

Kính gửi: Ban Sáng lập Dự án BelieveLedger (SoTinAI)

Tên tổ chức/Đơn vị: ..........................................................................................
Địa chỉ trụ sở: ................................................................................................
Mã số thuế / Giấy phép ĐKKD: ....................................................................
Người đại diện: ............................................ Chức vụ: ........................................
Điện thoại liên hệ: ...................................... Email: .............................................
Lĩnh vực hoạt động: Đại lý Thuế / Dịch vụ Kế toán / Tổ chức Tín dụng.

Sau khi tiếp cận và tìm hiểu giải pháp công nghệ "Nền tảng Quản trị Dữ liệu Dòng tiền, Lập Sổ Kế toán Số và Hỗ trợ Thẩm định Tín dụng — BelieveLedger", chúng tôi nhận thấy giải pháp có ý nghĩa thiết thực trong việc tháo gỡ điểm nghẽn ghi chép sổ kế toán theo Thông tư 152/2025/TT-BTC, chuẩn bị cho lộ trình bãi bỏ thuế khoán theo Nghị quyết 198/2025/QH15 và tạo nguồn dữ liệu minh bạch phục vụ thẩm định tín dụng.

Bằng văn bản này, chúng tôi bày tỏ sự quan tâm và thiện chí phối hợp với Ban Sáng lập dự án BelieveLedger triển khai các hoạt động hợp tác thử nghiệm (Pilot Testing) như sau:

1. Phạm vi thử nghiệm:
   - Thử nghiệm áp dụng giải pháp BelieveLedger trên tệp khách hàng quy mô dự kiến: ...... Hộ kinh doanh đang do đơn vị phụ trách quản lý/thẩm định.
   - Thử nghiệm tính năng tự động bóc tách sao kê ngân hàng, lập Sổ S1a/S2a và trích xuất Báo cáo Tóm tắt Thẩm định (1-Page Executive Memo).

2. Thời gian thử nghiệm dự kiến:
   - Từ ngày ...../...../2026 đến ngày ...../...../2026.

3. Đóng góp chuyên môn:
   - Cung cấp phản hồi chuyên môn về biểu mẫu kế toán, quy trình đối soát thực tế và trải nghiệm người dùng nhằm hoàn thiện sản phẩm.

Văn bản này thể hiện sự quan tâm và thiện chí hợp tác nghiên cứu, thử nghiệm công nghệ giữa hai bên, không phát sinh bất kỳ nghĩa vụ tài chính hoặc cam kết pháp lý ràng buộc nào cho đến khi các thỏa thuận chính thức được ký kết.

                                                ......., Ngày ..... tháng ..... năm 2026
                                                     ĐẠI DIỆN HỢP PHÁP ĐƠN VỊ
                                                       (Ký tên và đóng dấu)
```