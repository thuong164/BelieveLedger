Bản phát hành v1.2.0 đánh dấu bước chuyển hóa toàn diện của BelieveLedger (SoTinAI) từ mô hình thử nghiệm sang kiến trúc phân tán thực nghiệm (Data-Driven SSOT), thiết lập bộ tiêu chuẩn thiết kế Anti-Slop Manifesto 2026, phân rã trải nghiệm theo vai trò (Multi-Portal Personal UX), và hoàn thiện cơ chế khóa ủy quyền dữ liệu mật mã (Cryptographic Consent Gate).

### So sánh Thay đổi Trọng yếu so với Release v1.1.0

| Hạng mục kiến trúc | Phiên bản v1.1.0 | Phiên bản v1.2.0 |
| :--- | :--- | :--- |
| **Cây Merkle & Mật mã** | Mượn Merkle Root doanh thu (`rev_merkle_root`) cho mọi chỉ số; băm giả lập SHA-256 chuỗi | Cây Merkle RFC 6962 độc lập 100% cho từng chỉ số từ dữ liệu lá DB thật; kích thước cây chính xác (`tree_size = 935, 7, 5, 6...`) |
| **Mã kiểm toán Consent** | Hàm băm client-side FNV-1a giả lập (`formatConsentHash`) trong `labels.ts` | Cột `audit_hash VARCHAR(64)` trong DB; băm SHA-256 bất biến sinh từ Backend theo chuẩn mật mã |
| **Mã tham chiếu dữ liệu** | Chuỗi tĩnh hardcoded (`KV-POS-08`, `HDon-XML-TT78`, `VCB-DEBT-CAP`, `MANUAL-CSV`) | Tham chiếu động từ khóa chính DB thực tế: `TX-BANK-{id}`, `DOC-XML-{id}`, `TX-INV-{id}`, `TX-POS-{id}` |
| **Kiểm toán Persona** | Modal nguyên khối 1.085 dòng (`AuditTrailModal`) gộp chung HKD và Ngân hàng; chứa nút giả lập lỗi | Phân rã thành `HkdDataSealModal` (con dấu số mộc mạc) và `BankMerkleAuditDrawer` (chuyên sâu O(log N) kèm Consent Gate) |
| **Bảo vệ quyền dữ liệu** | Kiểm tra quyền truy cập ở mức route thông thường | Cổng khóa cứng **Consent Authorization Gate** tại `BankMerkleAuditDrawer` theo Điều 13 Khoản 3 Luật Các TCTD 32/2024/QH15 & Luật 91/2025/QH15 |
| **Hệ thống màu sắc UI** | Dải màu AI Blue mặc định (`#3b82f6` / `bg-blue-600`), chưa phân định thương hiệu portal | Triệt tiêu 100% AI Blue; phân định bảng màu theo vai trò (HKD: Emerald, Bank: Deep Sapphire Navy `#0c4a6e`, Tax: Warm Amber `#92400e`, Admin: Dark Slate) |
| **Tương tác Đăng xuất** | Nút bấm điều hướng thông thường | UX Destructive Action: hiệu ứng Rose hover, focus ring, tooltip thu gọn và hộp thoại an toàn `ConfirmationModal` |
| **Ngôn ngữ & Thuật ngữ** | Pha trộn song ngữ không đồng nhất ("bilingual slop", "Inbox", "Profiles", "Handle", "Dropzones") | Thuần Việt hóa 100% cây menu điều hướng và nhãn giao diện; bảo lưu chuẩn xác thuật ngữ kỹ thuật quốc tế (RFC 6962, SHA-256, FHS, DSCR, POS) |
| **Kỷ luật Git Governance** | Chưa có cơ chế chặn tự động ký tự unicode và slop | Pre-commit & commit-msg hooks chặn cứng unicode hyphens (`—`, `–`, `―`, `−`), unconstrained `transition-all`, và raw AI blues |
| **Bộ kiểm thử tự động** | 130 tests backend, 77 tests frontend | 141 tests backend passed (100%), 249 tests frontend passed (100%), 0 lỗi TypeScript build |

---

### 1. Mật mã Thực nghiệm & Merkle Tree Độc lập (RFC 6962)
- **Triệt tiêu toàn bộ Fake Cryptography & Merkle Borrowing**:
  - `trust_score`: Dựng từ 7 quy tắc đối soát tam giác thực nghiệm (`tree_size = 7`).
  - `tax_readiness`: Dựng từ danh sách chứng từ hóa đơn XML và 3 quy tắc thuế (`tree_size = số chứng từ + 3`).
  - `financial_health_score`: Dựng từ 5 lá trụ cột FHS (`tree_size = 5`).
  - `repayment_capacity` & `safe_credit_limit`: Dựng từ tập tham số FCFDS và trần nợ an toàn (`tree_size = 6`).
  - `total_revenue` & `net_cash_flow`: Dựng từ 935 và 1.190 giao dịch thực tế đã qua đối soát.
- **Mã băm kiểm toán ủy quyền bất biến**: Bổ sung migration và trường `audit_hash` vào bảng `consent_shares`. Xóa bỏ hoàn toàn hàm băm giả lập client-side trong `labels.ts`.

---

### 2. Phân rã Kiến trúc Đa Persona & Consent Gate
- **HkdDataSealModal.tsx**: Thành phần dành riêng cho Hộ kinh doanh tại Cổng HKD (`/passport`). Hiển thị con dấu số niêm phong `#BL-PASSPORT-2026`, thời gian đóng dấu chuẩn GMT+7, tỷ lệ mỏ neo xác thực (Bank & eTax), bảo vệ dữ liệu theo Luật 91/2025/QH15 & Nghị định 356/2025/NĐ-CP. Triệt tiêu 100% chuỗi hex 64 ký tự, $O(\log N)$ và tiền tố `0x00`/`0x01`.
- **BankMerkleAuditDrawer.tsx**: Thành phần dành riêng cho Cán bộ Tín dụng / Thẩm định tại Cổng Ngân hàng (`/bank/profiles/:id`, `/bank/handle`). Tích hợp **Consent Authorization Gate**: khi `consentAllowed = false`, tự động khóa toàn bộ dữ liệu Merkle và sổ sách, ngắt lệnh gọi API, kích hoạt cảnh báo tuân thủ Điều 13 Khoản 3 Luật Các tổ chức tín dụng số 32/2024/QH15 và Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.
- **Triệt tiêu nút Tamper Test trên UI thật**: Loại bỏ hoàn toàn nút bấm phá băm trên giao diện; chuyển toàn bộ kịch bản kiểm tra đột biến mật mã sang file unit test tự động `merkleVerification.test.ts` (Vitest).

---

### 3. Tiêu chuẩn Anti-Slop Manifesto 2026 & Design System
- **Ban hành Hiến chương AGENTS.md & 73 Anti-Slop Rules**: Bộ quy chuẩn thiết kế chống lại các mẫu giao diện mặc định của AI (The Anti-Slop Manifesto 2026 & Ad-Astra Slop Taxonomy 39 Tells).
- **Phân định Brand Color Palettes theo 4 Portals**:
  - Cổng Hộ Kinh Doanh: Sắc xanh Emerald.
  - Cổng Ngân Hàng: Sắc xanh Deep Sapphire Navy (`#0c4a6e`, `#082f49`, `#38bdf8`), đạt độ tương phản WCAG 2.1 AAA.
  - Cổng Cơ Quan Thuế: Sắc vàng Warm Amber / Imperial Ochre (`#92400e`, `#fbbf24`), thể hiện tính nghiêm cẩn của cơ quan quản lý tài khóa.
  - Cổng Quản Trị: Sắc xám Dark Slate & Cyan.
- **Động hóa Demo Account Selector**: Dropdown chọn tài khoản mẫu tại trang Đăng nhập tự động biến đổi màu sắc, đường viền, biểu tượng và nhãn nút CTA theo 3 nhóm vai trò.
- **UX Destructive Action cho nút Đăng xuất**: Cảnh báo sắc đỏ Rose (`rose-700` / `rose-300`) khi hover/focus, kèm hộp thoại xác nhận `ConfirmationModal`.
- **Thuần Việt hóa Menu điều hướng**: Chuẩn hóa toàn bộ nhãn thanh điều hướng, tiêu đề trang và breadcrumb; dọn dẹp song ngữ nửa vời.
- **HTML5 Semantic Landmarks**: Chuẩn hóa toàn bộ trang sang các thẻ ngữ nghĩa `<main>`, `<header>`, `<nav>`, `<aside>`, `<section>`, `<article>`, `<footer>`.

---

### 4. Kỷ luật Git Governance & Độ ổn định Hệ thống
- **Cơ chế kiểm soát pre-commit / commit-msg**: Chặn tự động các ký tự unicode hyphen, ép buộc sử dụng chuẩn ASCII minus (`-` U+002D), ngăn chặn unconstrained `transition-all`, và loại bỏ các class Tailwind AI blue mặc định.
- **Kết quả kiểm chứng thực nghiệm**:
  - Frontend: 32 test files, 249/249 tests passed (100%).
  - Backend: 141/141 pytest passed (100%).
  - Biên dịch Frontend: `tsc -b && vite build` thành công, 0 lỗi TypeScript, 0 lỗi CSS bundle.
  - Hồ sơ kỹ thuật Typst: [TAI_LIEU_KY_THUAT_BELIEVELEDGER.pdf](file:///g:/research/attacker-uel-2026/SoTinAI/docs/tech/TAI_LIEU_KY_THUAT_BELIEVELEDGER.pdf) biên dịch thành công, chuẩn hóa thông tin thành viên Hồ Minh Dũng.
