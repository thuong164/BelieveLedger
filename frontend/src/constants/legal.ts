/**
 * CĂN CỨ PHÁP LUẬT THỰC ĐỊNH CHO BELIEVELEDGER
 * Đối chiếu theo: docs/tech/SSOT_PHAP_LY_FINTECH_HKD_2026.md
 * Áp dụng các văn bản đã kiểm chứng trên Cổng Thông tin điện tử Chính phủ & Cơ sở dữ liệu VBPL Quốc gia.
 */

export const LEGAL_REFS = {
  // 1. Bảo vệ Dữ liệu Cá nhân (PDPL)
  DATA_PROTECTION: 'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định số 356/2025/NĐ-CP',
  DATA_PROTECTION_FULL:
    'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định số 356/2025/NĐ-CP (kế thừa Nghị định 13/2023/NĐ-CP)',
  DATA_PROTECTION_LAW: 'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
  DATA_PROTECTION_DECREE: 'Nghị định số 356/2025/NĐ-CP',
  DATA_PROTECTION_CONSENT_ARTICLE:
    'Điều 8 Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định số 356/2025/NĐ-CP',
  DATA_PROTECTION_RETENTION_NOTE:
    'Dữ liệu chia sẻ được kiểm soát theo Scoped Consent với quyền thu hồi tức thì (Instant Revocation). Chứng từ kế toán và sổ sách lưu trữ tối thiểu 05 năm theo quy định của Luật Kế toán.',

  // 2. Chế độ Kế toán & Bãi bỏ Thuế khoán
  TAX_ACCOUNTING: 'Thông tư số 152/2025/TT-BTC & Nghị quyết số 198/2025/QH15',
  TAX_ACCOUNTING_CIRCULAR: 'Thông tư số 152/2025/TT-BTC',
  TAX_REGIME_ABOLISH_KHOAN: 'Nghị quyết số 198/2025/QH15 & Nghị định số 141/2026/NĐ-CP',
  RES_198_2025: 'Nghị quyết số 198/2025/QH15',
  DECREE_141_2026: 'Nghị định số 141/2026/NĐ-CP',
  DECREE_68_2026: 'Nghị định số 68/2026/NĐ-CP',
  TAX_ACCOUNTING_REGIME: 'Chế độ kế toán hộ kinh doanh theo Thông tư số 152/2025/TT-BTC',
  TAX_ACCOUNTING_FORMS: 'Chế độ kế toán hộ kinh doanh theo Thông tư số 152/2025/TT-BTC',
  FORM_S1A: 'Mẫu S1a-HKD (Thông tư số 152/2025/TT-BTC)',
  FORM_S2A: 'Mẫu S2a-HKD (Thông tư số 152/2025/TT-BTC)',
  FORM_S1A_ISSUANCE: 'Ban hành kèm theo Thông tư số 152/2025/TT-BTC ngày 31/12/2025 của Bộ Tài chính',
  FORM_S2A_ISSUANCE: 'Ban hành kèm theo Thông tư số 152/2025/TT-BTC ngày 31/12/2025 của Bộ Tài chính',
  TAX_RATES_BY_INDUSTRY: 'Thông tư số 40/2021/TT-BTC (Phụ lục I)',

  // 3. Chính sách Thuế & Ngưỡng Doanh thu
  TAX_THRESHOLD_1B: 'Nghị định số 141/2026/NĐ-CP & Nghị định số 68/2026/NĐ-CP',
  TAX_THRESHOLD_1B_VND: 1_000_000_000,
  TAX_THRESHOLD_NEAR_RATIO: 0.8,
  TAX_THRESHOLD_NEAR_VND: 800_000_000,
  TAX_EXEMPTION_NOTE:
    'Miễn thuế GTGT & TNCN cho doanh thu ≤ 1 tỷ đồng/năm theo Nghị định 141/2026/NĐ-CP. Hộ có doanh thu > 1 tỷ đồng bắt buộc áp dụng HĐĐT máy tính tiền và nộp thuế theo tỷ lệ %.',

  // 4. Ngân hàng Mở, Sandbox & Cấp Tín dụng
  BANKING_CREDIT_LAW: 'Luật Các tổ chức tín dụng số 32/2024/QH15',
  BANKING_DATA_PROTECTION_ARTICLE:
    'Điều 13 Luật Các tổ chức tín dụng số 32/2024/QH15 (Bảo mật & Chia sẻ dữ liệu theo Consent)',
  BANKING_DIGITAL_LENDING_ARTICLE:
    'Điều 102 Khoản 2 Luật Các tổ chức tín dụng số 32/2024/QH15 (Xét duyệt cấp tín dụng giá trị nhỏ)',
  OPEN_API_TECHNICAL: 'Thông tư số 64/2024/TT-NHNN',
  OPEN_API_TECHNICAL_FULL: 'Tiêu chuẩn kỹ thuật kết nối Open API theo Thông tư số 64/2024/TT-NHNN',
  OPEN_API_EXPIRY_DAYS: 180,
  SANDBOX_DECREE: 'Nghị định số 94/2025/NĐ-CP',
  SANDBOX_CIRCULAR: 'Thông tư số 19/2026/TT-NHNN',
  AML_REGULATION: 'Thông tư số 27/2025/TT-NHNN & Luật Phòng, chống rửa tiền số 14/2022/QH15',
  AML_CIRCULAR: 'Thông tư số 27/2025/TT-NHNN',
  AML_LAW: 'Luật Phòng, chống rửa tiền số 14/2022/QH15',
  AML_TRANSFER_THRESHOLD_VND: 500_000_000,
  AML_CASH_THRESHOLD_VND: 400_000_000,

  // 4b. An toàn, Bảo mật Giao dịch Trực tuyến & Xác thực Sinh trắc học (NHNN)
  ONLINE_SECURITY_CIRCULAR: 'Thông tư số 50/2024/TT-NHNN',
  ONLINE_SECURITY_FULL: 'Quy định về an toàn, bảo mật cho việc cung cấp dịch vụ trực tuyến trong ngành ngân hàng theo Thông tư số 50/2024/TT-NHNN',
  BIOMETRIC_DECISION: 'Quyết định số 2345/QĐ-NHNN',
  BIOMETRIC_DECISION_FULL: 'Triển khai các giải pháp an toàn, bảo mật trong thanh toán trực tuyến và thanh toán thẻ ngân hàng theo Quyết định số 2345/QĐ-NHNN',

  // 5. Định Mức Chi Phí Sinh Hoạt & Lương Tối Thiểu Vùng
  MINIMUM_WAGE_DECREE: 'Nghị định số 293/2025/NĐ-CP',

  // 6. Giao dịch Điện tử, Thể thức & Hóa đơn Điện tử
  E_TRANSACTION_LAW: 'Luật Giao dịch điện tử số 20/2023/QH15',
  E_TRANSACTION_AUDIT_ARTICLE: 'Điều 9, 10, 12 Luật Giao dịch điện tử số 20/2023/QH15',
  E_INVOICE_REGULATION: 'Nghị định số 123/2020/NĐ-CP & Thông tư số 78/2021/TT-BTC',
  E_INVOICE_CIRCULAR: 'Thông tư số 78/2021/TT-BTC',
  ADMIN_DOC_REGULATION: 'Nghị định số 30/2020/NĐ-CP',

  // 7. Bảo vệ Ẩn danh Dữ liệu (K-Anonymity)
  K_ANONYMITY_MIN_K: 5,

  FORM_S1A_SHORT: 'Mẫu S1a-HKD',
  FORM_S2A_SHORT: 'Mẫu S2a-HKD',

  // 8. Nhãn Viết Tắt Chuẩn Mực Cho UI (Badges, Pills, Chips, Footers)
  SHORT: {
    LAW_91: 'Luật 91/2025/QH15',
    DECREE_356: 'NĐ 356/2025/NĐ-CP',
    DECREE_356_MICRO: 'NĐ 356/2025',
    DATA_PROTECTION_DECREE_SHORT: 'NĐ 356/2025/NĐ-CP',
    RES_198: 'NQ 198/2025/QH15',
    RES_198_SHORT: 'NQ 198/2025/QH15',
    RES_198_MICRO: 'NQ 198/2025',
    CIRCULAR_152: 'TT 152/2025/TT-BTC',
    CIRCULAR_152_SHORT: 'TT 152/2025/TT-BTC',
    CIRCULAR_152_MICRO: 'TT 152/2025',
    DECREE_141: 'NĐ 141/2026/NĐ-CP',
    DECREE_141_SHORT: 'NĐ 141/2026',
    DECREE_141_MICRO: 'NĐ 141/2026',
    LAW_32: 'Luật Các TCTD số 32/2024/QH15',
    LAW_32_SHORT: 'Luật Các TCTD 2024',
    CIRCULAR_64: 'TT 64/2024/TT-NHNN',
    CIRCULAR_50: 'TT 50/2024/TT-NHNN',
    DECISION_2345: 'QĐ 2345/QĐ-NHNN',
    DECREE_94: 'NĐ 94/2025/NĐ-CP',
    CIRCULAR_78: 'TT 78/2021/TT-BTC',
    CIRCULAR_78_MICRO: 'TT 78/2021',
    CIRCULAR_40: 'Thông tư số 40/2021/TT-BTC',
    CIRCULAR_40_SHORT: 'TT 40/2021/TT-BTC',
    CIRCULAR_40_MICRO: 'TT 40/2021',
    E_TRANSACTION_SHORT: 'Luật Giao dịch điện tử 20/2023/QH15',
  },

  // 9. Dòng chuẩn hóa tuân thủ tổng thể
  FOOTER_COMPLIANCE_LINE:
    'Tuân thủ TT 152/2025/TT-BTC • NĐ 141/2026/NĐ-CP • Luật 91/2025/QH15 • NĐ 356/2025/NĐ-CP',
} as const;
