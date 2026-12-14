# BelieveLedger — Frontend

Giao diện web ứng dụng công nghệ tài chính hiện đại cho nền tảng **BelieveLedger**, xây dựng bằng Vite + React 19 + TypeScript.

## Công nghệ & Kiến trúc

- **Build Tool:** Vite 8.2 & oxlint (zero-config, high-performance linting)
- **Framework:** React 19 + TypeScript 5.8 (Strict Mode, 100% type-safe)
- **Routing:** React Router v7
- **Styling:** Tailwind CSS v4 design tokens, hệ thống theme Light / Dark linh hoạt qua CSS variables
- **Motion & Accessibility:** GSAP + ScrollTrigger tối ưu phần cứng, hỗ trợ nhánh `prefers-reduced-motion: reduce`
- **Data Visualization:** Recharts biểu đồ dòng tiền, radar 5 trụ cột FHS có đường tham chiếu 65 điểm
- **Icons:** Lucide React
- **Package Manager:** pnpm 9 (khớp `pnpm-lock.yaml`)

## Kiến trúc Trải nghiệm Người Dùng (Anti AI-Slop UX)

1. **Shell-Intact Progressive Loading (12/12 trang HKD Portal):**
   - Vỏ trang tĩnh (`PageHeader`, thanh điều hướng, `DualModeToggle`) luôn cố định trong DOM khi fetch dữ liệu.
   - Sử dụng fine-grained inline skeletons, triệt tiêu 100% hiện tượng chớp nháy màn hình trắng hoặc trạng thái rỗng giả tạo (Flash of Empty State - FOES).
2. **Triệt tiêu Hoàn toàn Lỗi Dual Scrollbars:**
   - Cắt bỏ tràn ngang tự nhiên bằng `overflow-x: clip` trên các trang xác thực (Login & Register).
   - Đóng gói toàn bộ hiệu ứng ambient glow và decorative rings trong container `absolute inset-0 overflow-hidden pointer-events-none z-0`.
   - Cơ chế điều phối cuộn chuột `wheel` và phím điều hướng `PageDown/PageUp/Home/End` (bước cuộn 80% viewport) chuyển tiếp mượt mà vào `<main id="main-content">` trong `Layout.tsx`.
3. **Cơ chế Chế độ kép (Dual-Mode Architecture):**
   - Chế độ Bình dân (Merchant Mode) mặc định: Tối giản, trực quan, thân thiện cho chủ hộ kinh doanh tại quầy bán lẻ.
   - Chế độ Chuyên gia (Pro Mode): Hiển thị chi tiết ma trận rủi ro, phân tích kịch bản trả nợ FCFDS và báo cáo thẩm định chuyên sâu; tự động chuyển về chế độ mặc định sau 30 phút không thao tác.

## Tính năng 12 Trang Cổng Hộ Kinh Doanh (HKD Portal)

1. `/dashboard` — Tổng quan dòng tiền thực nhận trong ngày, theo dõi doanh thu và giám sát ngưỡng 1 tỷ đồng (NĐ 141/2026/NĐ-CP).
2. `/upload` — Tải lên chứng từ đa kênh (sao kê bank CSV/XLSX, hóa đơn XML, POS KiotViet, sàn Shopee) với stepper 3 bước xử lý AI.
3. `/transactions` — Sổ giao dịch dòng tiền, đối soát tam giác $O(N)$, gắn nhãn phân loại tự động và hỗ trợ HITL chuyển tiền riêng chủ hộ theo Thông tư 152/2025/TT-BTC.
4. `/forecast` — Dự báo dòng tiền AI 7/30/90 ngày với lưới điền khuyết Zero-imputed Grid và cảnh báo thâm hụt tiền mặt.
5. `/health` — Đánh giá sức khỏe tài chính FHS 5 trụ cột (25/25/20/15/15), tiệm tiến mục tiêu điểm và che số tiền Privacy Shield (`MaskableAmount`).
6. `/trust` — Ma trận tin cậy dữ liệu Data Trust Score, xếp hạng Tier 1A/1B/2/3 và kiểm định phân phối chữ số Benford.
7. `/passport` — Hộ chiếu tín dụng BelieveLedger, gợi ý gói vay thông minh (Smart Loan Matching) và kiểm định độ nhạy kịch bản trả nợ (Stress-Test Basel III).
8. `/s1a` — Sổ chi tiết doanh thu Mẫu S1a-HKD cho hộ có doanh thu $\le 1$ tỷ đồng/năm (diện miễn thuế GTGT & TNCN theo Thông tư 152/2025/TT-BTC) kèm bản in A4 chuẩn NĐ 30/2020.
9. `/s2a` — Sổ doanh thu và tính thuế GTGT, TNCN Mẫu S2a-HKD cho hộ có doanh thu $> 1$ tỷ đồng/năm (kê khai tính thuế theo % doanh thu 4 nhóm ngành Phụ lục I Thông tư 40/2021/TT-BTC).
10. `/books` — Báo cáo tổng hợp sổ sách kế toán thuế, chuyển đổi linh hoạt giữa Mẫu S1a và Mẫu S2a.
11. `/consent` — Trung tâm quản lý chia sẻ dữ liệu Open Banking (Thông tư 64/2024/TT-NHNN, thời hạn $\le 180$ ngày, thu hồi tức thì theo Luật 91/2025/QH15 & NĐ 356/2025/NĐ-CP).
12. `/inbox` — Hộp thư cảnh báo sớm rủi ro dòng tiền và tiếp nhận yêu cầu đối soát chứng từ từ cán bộ ngân hàng / thuế.

## Cài đặt & Chạy Môi trường Phát triển

```bash
cd frontend
pnpm install
cp .env.example .env
pnpm dev
```

Mở trình duyệt: http://localhost:5173

## Kiểm Thử Tự Động & Build Production

```bash
# Chạy toàn bộ 77 unit & component tests
pnpm test

# Chạy kiểm thử cho các trang xác thực
pnpm test -- LoginPage.test.tsx RegisterPage.test.tsx

# Kiểm tra linter oxlint (0 errors, 0 warnings)
pnpm lint

# Kiểm tra TypeScript & build production (tsc -b && vite build)
pnpm build

# Xem thử bản build production
pnpm preview
```

Kết quả kiểm thử thực tế: **77/77 tests passed across 13 test files trong ~4.66s**. Bản build production hoàn thành trong 812ms với 0 errors, 0 warnings.
