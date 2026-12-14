import {
  FINANCE_SHARE_SOURCE_LABELS,
  type FinanceShareSource,
} from '../constants/consent';

export function financeShareConsentUrl(from: FinanceShareSource = 'dashboard'): string {
  const params = new URLSearchParams({ preset: 'finance', from });
  return `/consent?${params.toString()}`;
}

export function financeShareSourceLabel(from: FinanceShareSource): string {
  return FINANCE_SHARE_SOURCE_LABELS[from];
}
