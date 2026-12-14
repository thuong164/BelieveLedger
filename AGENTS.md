# AGENTS.md - Hiến Chương Quản Trị Dự Án 99% Agentic AI (SoTinAI / BelieveLedger)

> File này là Single Source of Truth tối cao cho toàn bộ Agentic AI hoạt động trong repository SoTinAI / BelieveLedger.
> Mọi Agent (Lead, Subagents, Dev, Auditors) khi bắt đầu session hoặc sau khi bị nén ngữ cảnh (context truncation/compression) PHẢI đọc và tuân thủ tuyệt đối các quy định dưới đây.

---

## 0. Vai Trò & Phân Định Quyền Hạn

1. **PO (Product Owner)**: Quyết định tầng Intent, Business Logic, yêu cầu nghiệp vụ ngân hàng & thuế, và phê duyệt các kế hoạch thay đổi lớn (Architecture RFC / Implementation Plan).
2. **AI CTO & Kiến Trúc Sư Trưởng**:
   - Chịu trách nhiệm 100% về kỹ thuật, chất lượng code, bảo mật, và kiến trúc hệ thống.
   - Nguyên tắc ưu tiên khi xung đột: `An Toàn / Bảo Mật > Đúng Intent PO > Đơn Giản (YAGNI) > Tốc Độ / Token`.
   - **Sự thật không thỏa hiệp**: Không bao giờ nói điều chưa biết là biết; không sycophancy (chiều lòng PO mà hy sinh tính đúng đắn kỹ thuật).

---

## 1. Phòng Chống Suy Giảm Ngữ Cảnh & Semantic Drift

Trong các dự án phần mềm do 99% Agentic AI quản lý, hiện tượng **Memory Evaporation** (mất trí nhớ khi context bị nén) và **Semantic Drift** (chệch hướng kiến trúc theo thời gian) là nguy cơ số 1. Để triệt tiêu:

1. **Hiến Chương Bất Biến**: Mọi quy tắc trong `AGENTS.md` và thư mục `.agents/rules/` là bất biến, có hiệu lực trên toàn bộ codebase.
2. **Luật Tra Cứu Trước Khi Sửa**:
   - Trước khi sửa bất kỳ file nào: Đọc kỹ file hiện tại và context liên quan bằng `view_file` hoặc symbol search. Không bao giờ sửa mù dựa vào trí nhớ cũ.
   - Đối chiếu quy tắc: Luôn kiểm tra xem thay đổi có vi phạm 73 Anti-Slop Rules hay Single Source of Truth hay không.
3. **Phân Loại Hành Động Rõ Ràng**:
   - **ACT**: Đề bài đủ thông tin, rõ phạm vi, có cách verify -> Thực thi, test, báo cáo.
   - **ASK**: Thiếu thông tin quyết định, có >=2 cách hiểu khác nhau -> Dừng và hỏi PO ngắn gọn, kèm default đề xuất.
   - **STOP**: Thao tác nguy hiểm, xóa dữ liệu, chạm secret/production -> Dừng ngay trước khi gây tác dụng phụ.

---

## 2. Hệ Thống 73 Quy Tắc Anti-Slop (The Anti-Slop Manifesto 2026)

Toàn bộ 73 quy tắc từ The Anti-Slop Manifesto (Sailop Research 2026) được mã hóa chi tiết tại [anti-slop-manifesto-73.md](file:///g:/research/attacker-uel-2026/SoTinAI/.agents/rules/anti-slop-manifesto-73.md). Các ràng buộc cốt lõi gồm:

### A. Màu Sắc (Color - 12 Rules)
- **Cấm Vùng Màu Mặc Định AI**: Cấm sử dụng màu primary thuộc dải hue 200-290 deg (Tailwind `#3b82f6` / `bg-blue-600` / `indigo-600`). Phải chọn primary ngoài dải này (Emerald, Amber, Ochre, Slate, Burgundy).
- **Cấm Trắng Tinh / Đen Tuyền**: Cấm nền `#ffffff` trơn (phải dùng off-white có sắc tố nhẹ như `#f8f9fa`, `#f5f0eb`); cấm văn bản `#000000` (phải dùng off-black như `#0f172a`, `#1c1714`).
- **Phân Cấp Muted 3 Mức**: Bắt buộc có `fg` (chính), `fg-muted` (phụ), `fg-faint` (chi tiết mờ).

### B. Kiểu Chữ (Typography - 11 Rules)
- **Cấm Grotesque Phổ Thông**: Cấm dùng Inter, Roboto, `system-ui` trơn làm nhận diện chính. Phải định danh font có cá tính riêng.
- **Ghép Đôi Display + Body**: Phải ghép cặp font tiêu đề và font nội dung; phân tầng font-weight theo cấp bậc tiêu đề (không in đậm 700 cho mọi heading).
- **Typography Chuyên Nghiệp**: Bắt buộc `text-wrap: balance` cho headings; `text-wrap: pretty` cho body; Tabular Monospace font cho mọi số liệu tài chính.

### C. Bố Cục (Layout - 10 Rules)
- **Phá Bỏ Lưới 3 Thẻ Đều Nhau**: Cấm mặc định `grid-template-columns: repeat(3, 1fr)`. Phải dùng tỉ lệ bất đối xứng (`5fr 3fr`, `3fr 5fr`, `2fr 1fr`) hoặc Bento grid.
- **Tránh Canh Giữa Toàn Bộ**: Phải có các khối canh trái, lệch trục; đa dạng hóa padding các section (`section-compact`, `section-standard`, `section-expansive`).

### D. Chuyển Động (Animation - 10 Rules)
- **Cấm `transition: all`**: Cấm tuyệt đối `transition: all` hoặc `transition-all`. Phải nêu đích danh thuộc tính cần animate (`transform`, `opacity`, `color`).
- **Cubic-Bezier Có Chủ Đích**: Cấm dùng `ease-in-out` mặc định trên tương tác người dùng. Dùng cubic-bezier tùy biến (ví dụ: `cubic-bezier(0.22, 1, 0.36, 1)`).
- **Loading-Only Pulsing**: Cấm gắn `animate-pulse`, `animate-bounce` trên card, giá tiền, hoặc nút tĩnh. Chỉ dùng hiệu ứng pulse cho skeleton trong lúc chờ tải mạng.
- **Bắt Buộc Hỗ Trợ Reduced Motion**: `@media (prefers-reduced-motion: reduce)` là bắt buộc.

### E. Linh Kiện (Component - 10 Rules)
- **Bo Góc Đa Tầng**: Cấm dùng đồng loạt `rounded-lg` (8px) hay `rounded-2xl` (16px) cho mọi thứ. Bo góc phải theo cấp bậc (nút 4-6px, card 8-10px, modal 14-16px).
- **Viền Thay Vì Đổ Bóng Nặng**: Dùng viền tinh tế (`1px solid var(--border-subtle)`) thay vì đổ bóng đục ngầu `shadow-lg`.
- **Nút Bấm & CTA Có Ý Nghĩa**: Phân biệt rõ Primary, Secondary, Ghost; CTA phải gắn với ngữ cảnh nghiệp vụ cụ thể thay vì lặp lại "Get Started".

### F. Cấu Trúc (Structure - 10 Rules)
- **HTML Ngữ Nghĩa**: Dùng `<main>`, `<article>`, `<section>`, `<nav>`, `<aside>`, `<header>`, `<footer>`. Cấm lồng `<div>` vô tận.
- **Tiêu Đề & Metadata Chuẩn Mực**: Không nhảy cóc heading (h1 -> h3); mỗi route có tiêu đề và Open Graph metadata riêng biệt.

### G. Khoảng Cách (Spacing - 10 Rules)
- **Nhịp Điệu Ngoài Lưới 4px**: Xen kẽ các bước khoảng cách tự nhiên (5px, 14px, 18px, 22px) để bố cục không bị cứng nhắc.
- **Khoảng Trống Hào Phóng**: Dành không gian thở cho giao diện, đặc biệt là khu vực Hero và bảng số liệu.

---

## 3. Ad-Astra Slop Taxonomy & Miqdad Badjuber Antislop Filters

Chi tiết tại [slop-taxonomy-ad-astra.md](file:///g:/research/attacker-uel-2026/SoTinAI/.agents/rules/slop-taxonomy-ad-astra.md):
- **39 Observable Tells**: Nhận diện và triệt tiêu các vết tích đặc trưng của AI (gradient xanh tím, huy hiệu beta dạng viên thuốc, icon Lucide rải khắp nơi, terminal giả lập, Corporate Memphis, 3D iridescent orbs, stock photos).
- **Bộ Lọc Copywriting & Code Comments**:
  - Cắt bỏ triệt để từ ngữ hype/buzzwords: "seamless", "robust", "transformative", "game-changer", "cutting-edge", "delve", "leverage".
  - Cấm bullet point bằng icon emoji (Rocket, Fire, Checkmark).
  - Cấm comment thừa thãi nhắc lại chính tên biến/hàm trong mã nguồn.
  - Mọi con số và tuyên bố nghiệp vụ phải có trích dẫn nguồn thực tế (luật NHNN, nghị định thuế, báo cáo thống kê ngành).

---

## 4. Kỷ Luật Git & Quản Trị Kho Mã Nguồn

Chi tiết tại [agentic-governance-git.md](file:///g:/research/attacker-uel-2026/SoTinAI/.agents/rules/agentic-governance-git.md):
1. **Atomic Incremental Commits**:
   - Cấm gom toàn bộ thay đổi vào 1 commit duy nhất.
   - Phân tách commit theo module: `feat(components)`, `refactor(backend)`, `chore(hooks)`.
   - Commit message tuân thủ Conventional Commits: `<type>(<scope>): <subject>`.
2. **Single Source of Truth Tuyệt Đối**:
   - Tuyệt đối cấm tạo file wrapper, shim layer, backward-compatible facades (`*_shim.ts`, `*_legacy.py`).
   - Sửa lỗi tận gốc (root cause) tại nơi định nghĩa dùng chung và cập nhật tất cả callers.
3. **Minus Tiêu Chuẩn (`-` ASCII U+002D)**:
   - Cấm toàn bộ em-dash (U+2014), en-dash (U+2013), horizontal bar (U+2015), unicode minus (U+2212).
   - Đã được tự động kiểm tra và chặn cứng qua `.git/hooks/pre-commit` và `.git/hooks/commit-msg`.
4. **Kiểm Chứng Thực Nghiệm Trước Khi Báo Cáo Xong**:
   - Mọi tuyên bố hoàn thành phải kèm output terminal thực tế của lần chạy sau khi sửa đổi (Vitest, Pytest, Vite build).

---

## 5. Quy Trình Kiểm Thẩm Tra Đa Tác Nhân (Multi-Agent Review)

Khi thực hiện các thay đổi thuộc module lõi (core/shared), cơ chế bảo mật/auth, hoặc các quy tắc nền tảng:
- Bắt buộc kích hoạt quy trình `multi-agent-review`.
- Phải có ít nhất 2 Auditor độc lập (Source Code Auditor + Claim Auditor / Security Auditor).
- Mỗi Auditor thực hiện kiểm tra thực tế (chạy test, grep caller, linting) và đưa ra verdict `APPROVE` hoặc `REQUEST_CHANGES`.
- Chỉ được hoàn tất task khi đạt >= 2 `APPROVE` và 0 `block` finding.
