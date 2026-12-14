// Formatters dùng chung toàn app (singleton - tránh tạo Intl mới mỗi lần gọi)
const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const vndCompact = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const dateFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** 1.234.567 (vi-VN) */
export function fmt(n: number | null | undefined): string {
  return vnd.format(Number.isFinite(n) ? Math.round(n!) : 0);
}

/** 1.234.567 đ */
export function fmtVND(n: number | null | undefined): string {
  return `${vnd.format(Number.isFinite(n) ? Math.round(n!) : 0)} đ`;
}

/** 1.234.567 đ hoặc •••••••• đ khi bật Khiên Riêng Tư */
export function fmtMaskedVND(n: number | null | undefined, isMasked: boolean, currencySuffix = true): string {
  if (isMasked) return `••••••••${currencySuffix ? ' đ' : ''}`;
  return fmtVND(n);
}

/** Số âm có dấu trừ rõ ràng, ví dụ: -1.234.567 đ */
export function fmtSigned(n: number | null | undefined): string {
  return `${n !== null && n !== undefined && n < 0 ? '-' : ''}${fmtVND(Math.abs(Number.isFinite(n) ? Math.round(n!) : 0))}`;
}

/** Compact VN: 12,5 triệu / 1,2 tỷ */
export function compactVND(n: number | null | undefined): string {
  const v = Number.isFinite(n) ? n! : 0;
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${vndCompact.format(v / 1e9)} tỷ`;
  if (abs >= 1e6) return `${vndCompact.format(v / 1e6)} triệu`;
  return `${vnd.format(Math.round(v))} đ`;
}

/** dd/MM/yyyy theo vi-VN; an toàn với input lạ */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : dateFmt.format(d);
}

/** Trang chủ theo role (dùng sau login + khi role không đúng route) */
export function homeForRole(role: string | undefined): string {
  switch (role) {
    case 'bank': return '/bank';
    case 'tax': return '/tax';
    case 'admin': return '/admin';
    default: return '/dashboard';
  }
}

/** Đếm ngược số ngày còn lại đến hạn từ chuỗi ISO */
export function fmtDaysLeft(expiresAt: string | null | undefined): string {
  if (!expiresAt) return 'Hiệu lực vô thời hạn';
  const exp = new Date(expiresAt);
  if (Number.isNaN(exp.getTime())) return '-';
  const now = new Date();
  const diffMs = exp.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Đã hết thời hạn hiệu lực';
  if (diffDays === 0) return 'Hết hạn hôm nay';
  return `Còn ${diffDays} ngày hiệu lực`;
}
