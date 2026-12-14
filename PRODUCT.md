# BelieveLedger — Product Specification & UX Standards

## Tổng quan sản phẩm

BelieveLedger là nền tảng hạ tầng tài chính trung gian kết nối Hộ kinh doanh (HKD), Tổ chức tín dụng (Ngân hàng) và Cơ quan Quản lý Thuế thông qua cơ chế chia sẻ dữ liệu có ủy quyền minh bạch (Purpose-specific Scoped Consent) theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Thông tư số 64/2024/TT-NHNN.

Hệ thống phân tách ranh giới nghiệp vụ độc lập thành 3 phân hệ cổng chuyên biệt:

1. **Cổng Hộ Kinh Doanh (HKD Portal):** Môi trường điều hành tài chính và sổ sách kế toán thuế dành cho chủ hộ cá thể và kế toán dịch vụ. Tích hợp kiến trúc Chế độ kép (Chế độ Bình dân mặc định và Chế độ Chuyên gia Pro Mode), đối soát doanh thu đa kênh $O(N)$, lập Sổ S1a-HKD (doanh thu $\le 1$ tỷ/năm) và Sổ S2a-HKD (tính thuế % doanh thu $> 1$ tỷ/năm theo Thông tư 152/2025/TT-BTC & Phụ lục I Thông tư 40/2021/TT-BTC), và trung tâm ủy quyền chia sẻ dữ liệu (Consent Hub).
2. **Cổng Ngân Hàng (Bank Portal / Underwriting Workspace):** Môi trường thẩm định tín dụng điện tử dành cho cán bộ thẩm định SME/HKD của các TCTD (Vietcombank, BIDV, VietinBank) theo Luật Các TCTD số 32/2024/QH15. Phân tích chỉ số FHS 5 trụ cột, ma trận rủi ro DSCR/FCFDS, kiểm định độ nhạy kịch bản trả nợ (Stress-Test Basel III), và xuất bản Digital Underwriting Memo 1 trang.
3. **Cổng Cơ Quan Thuế (Tax Portal / Inspection Dashboard):** Phân hệ giám sát tuân thủ thuế khi bãi bỏ thuế khoán theo Nghị quyết 198/2025/QH15 & Nghị định 141/2026/NĐ-CP. Đánh giá chỉ số sẵn sàng kê khai (Tax Readiness Score), giám sát báo cáo S1a/S2a, và xuất bản báo cáo phân tích vĩ mô ẩn danh theo chuẩn K-Anonymity ($K \ge 5$).

## Quy chuẩn luồng Đăng ký tài khoản (Auth & Onboarding 2026)

Trang Đăng ký (`RegisterPage.tsx`) tuân thủ nghiêm ngặt thể chế quản lý hộ kinh doanh và an toàn thông tin:
- **Phân định vai trò:** Chỉ cho phép đăng ký vai trò Hộ kinh doanh (`hkd`) qua giao diện công khai; vai trò Ngân hàng và Thuế được cấp phát nội bộ qua RBAC.
- **Khai báo phân loại ngành nghề:** Dropdown chọn 4 nhóm ngành tính thuế theo Phụ lục I Thông tư 40/2021/TT-BTC (1.5%, 7.0%, 4.5%, 3.0%).
- **Lựa chọn quy mô doanh thu:** Phân định chế độ kế toán theo ngưỡng 1 tỷ đồng/năm (S1a-HKD thuộc diện miễn thuế vs S2a-HKD thuộc diện nộp thuế theo % doanh thu).
- **Chính sách mật khẩu OWASP:** Client-side và Backend validator cưỡng chế mật khẩu tối thiểu 8 ký tự, phải bao gồm cả chữ cái và chữ số; kiểm tra live-match với trường Xác nhận mật khẩu.
- **Kiểm soát Mã số thuế (MST):** Regex chuẩn hóa 10 chữ số hoặc 13 chữ số (`^(\d{10}|\d{10}-\d{3}|\d{13})$`).
- **Bảo vệ quyền riêng tư (Explicit Opt-in):** Checkbox cam kết đồng ý xử lý dữ liệu và chia sẻ tín dụng khởi tạo ở trạng thái chưa chọn (`false`), tuân thủ Điều 9 Luật 91/2025/QH15 & Khoản 3 Điều 6 Nghị định 356/2025/NĐ-CP.

## Brand Personality

**Institutional · Clear · Accountable**

- **Giọng điệu:** Nghiêm cẩn, minh bạch, chuẩn mực thể chế tài chính; tôn trọng sự thật số liệu (Data Provenance); kiên quyết bài trừ giao diện "fintech giải trí", AI tím neon hay các thành phần trang trí gây nhiễu nhận thức.
- **Nguyên lý cốt lõi:** Bằng chứng kiểm toán mật mã (Merkle Inclusion Proof RFC 6962 SHA-256) và giải trình thuật ngữ rõ ràng (Explainable AI), bảo vệ bí mật kinh doanh và quyền riêng tư của chủ hộ.

## Nguyên tắc Thiết kế Giao diện (Anti AI-Slop Design Principles)

1. **Task over chrome** — Mọi thành phần hiển thị đều phục vụ trực tiếp một câu hỏi nghiệp vụ (ai? số liệu nào? căn cứ pháp lý gì? hành động tiếp theo là gì?).
2. **Shell-Intact Progressive Loading** — Khung trang (`PageHeader`, DualModeToggle, thanh điều hướng) luôn hiển thị thường trực khi đang tải dữ liệu. Sử dụng inline skeleton tinh chỉnh, tuyệt đối không dùng spinner che toàn màn hình và triệt tiêu 100% hiện tượng Flash of Empty State (FOES).
3. **Zero Scrollbar Glitches** — Không để xảy ra lỗi Dual Scrollbars; sử dụng `overflow-x: clip` và đóng gói toàn bộ ambient glow/decorative rings trong container `absolute inset-0 overflow-hidden pointer-events-none z-0`.
4. **Consent-bounded honesty** — Số liệu chưa được ủy quyền phải hiển thị trạng thái khóa quyền rõ ràng, tuyệt đối không giả lập số liệu ảo.
5. **Numbers first & Accessible Contrast** — Số liệu tài chính, FHS, hạn mức tín dụng hiển thị sắc nét với tương phản cao đạt chuẩn WCAG 2.1 AA (≥ 4.5:1), hỗ trợ chế độ xem ngoài trời và bảo vệ thị giác.
6. **Motion = State** — Các hiệu ứng chuyển động GSAP có thời lượng ngắn (200–300ms), thông báo trạng thái thay đổi rõ ràng, và tự động tắt khi người dùng bật `prefers-reduced-motion: reduce`.
