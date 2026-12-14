/** Kỳ quý hiện tại, ví dụ 2026-Q3 */
export function currentQuarterPeriod(date = new Date()): string {
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  return `${date.getFullYear()}-Q${quarter}`;
}
