export interface BankProfile {
  consent_id: number;
  consent_created_at?: string;
  consent_expires_at?: string;
  bank_org_id?: number;
  bank_org_name?: string;
  owner: { id: number; name: string; business?: string; tax_code?: string; industry?: string; region?: string };
  shared_fields: Record<string, boolean>;
  passport: Record<string, unknown> | null;
  risk_alerts?: Array<{
    alert_type: string;
    severity: string;
    title: string;
    detail?: string;
    reason_code?: string;
    transaction_id?: number;
    explanation?: Record<string, unknown>;
  }>;
  feedback_items?: Array<{
    id: number;
    message: string;
    status: string;
    created_at: string;
    bank_org_name?: string | null;
  }>;
  feedback_count?: number;
  sharing_status?: string;
  review?: {
    marked_missing_documents: boolean;
    note?: string | null;
    approved_by_1?: number | null;
    approved_by_2?: number | null;
  };
}

import { AlertTriangle, Clock, CheckCircle2, type LucideIcon } from 'lucide-react';
import { BANK_PROFILE_STATUS_LABELS } from '../../constants/labels';

export function profileStatus(profile: BankProfile): { label: string; cls: string; icon?: LucideIcon } {
  if (profile.review?.marked_missing_documents) return { ...BANK_PROFILE_STATUS_LABELS.missing_documents, icon: AlertTriangle };
  if ((profile.risk_alerts?.length || 0) > 0) return { ...BANK_PROFILE_STATUS_LABELS.risk_alert, icon: AlertTriangle };
  if (!profile.passport) return { ...BANK_PROFILE_STATUS_LABELS.waiting_passport, icon: Clock };
  return { ...BANK_PROFILE_STATUS_LABELS.ready_underwriting, icon: CheckCircle2 };
}

export function dedupeProfilesByOwner(profiles: BankProfile[]): BankProfile[] {
  const map = new Map<number, BankProfile>();
  for (const p of profiles) {
    const existing = map.get(p.owner.id);
    if (!existing || p.consent_id > existing.consent_id) {
      map.set(p.owner.id, p);
    }
  }
  return Array.from(map.values());
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');
}

export function computeBankSummary(profiles: BankProfile[]) {
  const unique = dedupeProfilesByOwner(profiles);
  const withPassport = unique.filter(p => p.passport);
  // Chỉ tính trung bình trên các passport CÓ điểm số thật (consent mask có thể bỏ field → undefined → NaN)
  const healthScores = withPassport
    .map(p => p.passport!.financial_health_score)
    .filter((v): v is number => typeof v === 'number');
  const trustScores = withPassport
    .map(p => p.passport!.trust_score)
    .filter((v): v is number => typeof v === 'number');
  const avgHealth = healthScores.length
    ? healthScores.reduce((sum, s) => sum + s, 0) / healthScores.length
    : 0;
  const avgTrust = trustScores.length
    ? trustScores.reduce((sum, s) => sum + s, 0) / trustScores.length
    : 0;

  let flaggedProfiles = 0;
  const riskCounts: Record<string, number> = {};

  withPassport.forEach(p => {
    const risks = (p.passport!.risk_indicators as Record<string, boolean>) || {};
    const hasFlag = Object.values(risks).some(Boolean);
    if (hasFlag) flaggedProfiles += 1;
    Object.entries(risks).forEach(([key, flagged]) => {
      if (flagged) riskCounts[key] = (riskCounts[key] || 0) + 1;
    });
  });

  return {
    count: unique.length,
    withPassport: withPassport.length,
    avgHealth,
    avgTrust,
    flaggedProfiles,
    riskCounts,
  };
}
