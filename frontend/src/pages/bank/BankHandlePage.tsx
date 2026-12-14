import { useState } from 'react';
import { CheckCircle2, FileOutput, Loader2, ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import { useBankOrg } from '../../contexts/BankOrgContext';
import { fmtVND } from '../../utils/format';
import {
  BankComplianceBadge,
  BankHeroHeader,
  BankLinkButton,
  BankPill,
  BankPrimaryButton,
  BankSecondaryButton,
  BankSection,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankSurface,
} from './BankUi';
import BankMerkleAuditDrawer from '../../components/fintech/BankMerkleAuditDrawer';
import { SlotValueSkeleton } from '../../components/fintech/BankSkeletons';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { CONSENT_FIELD_LABELS } from '../../constants/labels';

const PRICE = 200_000;

export default function BankHandlePage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const [params, setParams] = useSearchParams();
  const { profiles, loading, error: profileError } = useBankProfiles(activeOrg?.id);
  const isInitialLoading = (loading || orgLoading) && profiles.length === 0;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; duplicate: boolean } | null>(null);
  const [extractError, setExtractError] = useState('');
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);

  const error = profileError?.message || extractError;

  const selectedId = Number(params.get('profile'));
  const selected = profiles.find(profile => profile.owner.id === selectedId);
  const sharedCount = selected ? Object.values(selected.shared_fields).filter(Boolean).length : 0;

  const extract = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setExtractError('');
    try {
      const response = await api.createBankExtraction(selected.owner.id, `bank-extract-${selected.consent_id}`);
      invalidateCache('bank-billing');
      if (activeOrg?.id) {
        invalidateCache(`bank-billing:${activeOrg.id}`);
      }
      setResult({
        duplicate: response.duplicate,
        text: response.duplicate
          ? 'Lượt trích xuất này đã được ghi nhận trước đó. Không phát sinh thêm chi phí.'
          : `Đã ghi nhận trích xuất thành công: ${fmtVND(response.fee_vnd)}.`,
      });
    } catch (e) {
      setExtractError(e instanceof Error ? e.message : 'Không thể trích xuất hồ sơ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title="Trích Xuất Hồ Sơ"
        titleAccent="Xử lý ủy quyền dữ liệu nội bộ."
        description="Chọn một hồ sơ đã được ủy quyền, kiểm tra phạm vi dữ liệu và xác nhận chi phí trước khi ghi nhận lượt trích xuất."
        badge={<BankComplianceBadge />}
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {!loading && !profiles.length ? (
        <EmptyState title="Chưa có hồ sơ để xử lý" description="Cần ủy quyền dữ liệu còn hiệu lực trước khi trích xuất." />
      ) : (
        <>
          <BankShowcaseBanner
            icon={FileOutput}
            label="Quy trình trích xuất"
            title={selected ? selected.owner.business || selected.owner.name : isInitialLoading ? <SlotValueSkeleton size="md" className="w-52 mt-1" /> : 'Chọn hồ sơ để bắt đầu'}
            stats={
              selected ? (
                <>
                  <span className="text-slate-600 dark:text-slate-400">
                    Hồ sơ ủy quyền <strong>#{selected.consent_id}</strong>
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{sharedCount}</strong> nhóm dữ liệu
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    Đơn giá: <strong>{fmtVND(PRICE)}</strong>
                  </span>
                </>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">
                  <strong>{isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : profiles.length}</strong> hồ sơ khả dụng
                </span>
              )
            }
          />

          <BankStatGrid cols={3}>
            <BankStatCard
              label="Hồ sơ khả dụng"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : profiles.length}
              hint="Ủy quyền dữ liệu còn hiệu lực"
            />
            <BankStatCard
              label="Đơn giá trích xuất"
              value={fmtVND(PRICE)}
              hint="Mỗi lượt trích xuất"
            />
            <BankStatCard
              label="Nhóm dữ liệu đã chọn"
              value={selected ? sharedCount : isInitialLoading ? <SlotValueSkeleton size="lg" /> : '-'}
              hint={selected ? 'Theo ủy quyền dữ liệu hiện tại' : 'Chưa chọn hồ sơ'}
              valueClassName="text-portal-text"
            />
          </BankStatGrid>

          <BankSurface large>
            <BankSection title="1. Chọn hồ sơ" description="Chọn hộ kinh doanh cần trích xuất dữ liệu.">
              <select
                value={selectedId || ''}
                disabled={loading || !profiles.length}
                onChange={event => {
                  setResult(null);
                  setParams(event.target.value ? { profile: event.target.value } : {});
                }}
                className="mt-1 w-full max-w-xl rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2.5 text-sm outline-none focus:border-portal-ring focus:ring-3 focus:ring-portal-ring/15 dark:border-slate-700 dark:bg-slate-900 disabled:opacity-60"
              >
                {loading && !profiles.length ? (
                  <option value="">Đang tải danh sách hồ sơ...</option>
                ) : (
                  <option value="">Chọn một hồ sơ</option>
                )}
                {profiles.map(profile => (
                  <option key={profile.owner.id} value={profile.owner.id}>
                    {profile.owner.business || profile.owner.name}
                  </option>
                ))}
              </select>
            </BankSection>

            {selected ? (
              <>
                <BankSection
                  title="2. Dữ liệu sẽ được trích xuất"
                  description="Chỉ gồm các nhóm HKD đã cấp quyền trong hồ sơ ủy quyền dữ liệu hiện tại."
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="m-0 text-sm font-bold text-slate-950 dark:text-white">
                        {selected.owner.business || selected.owner.name}
                      </p>
                      <p className="mt-1 mb-0 text-sm text-slate-500">
                        Hồ sơ ủy quyền #{selected.consent_id} · {sharedCount} nhóm dữ liệu
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(selected.shared_fields)
                          .filter(([, value]) => value)
                          .map(([key]) => (
                            <BankPill key={key} tone="bank">
                              {CONSENT_FIELD_LABELS[key] || key}
                            </BankPill>
                          ))}
                      </div>
                    </div>
                    <BankLinkButton to={`/bank/profiles/${selected.owner.id}`}>Kiểm tra chi tiết →</BankLinkButton>
                  </div>
                </BankSection>

                <BankSection title="3. Xác nhận chi phí">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="m-0 text-3xl font-mono font-bold text-slate-950 dark:text-white">{fmtVND(PRICE)}</p>
                      <p className="mt-1 mb-0 text-sm text-slate-500">
                        Ghi nhận một lượt trích xuất vào biểu phí. Cơ chế chống trùng lặp (Idempotency) đảm bảo không tính phí hai lần.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <BankSecondaryButton onClick={() => setAuditDrawerOpen(true)}>
                        <ShieldCheck size={16} />
                        Thẩm tra toàn vẹn Merkle
                      </BankSecondaryButton>
                      <BankPrimaryButton onClick={extract} disabled={busy}>
                        {busy ? <Loader2 size={16} className="animate-spin" /> : <FileOutput size={16} />}
                        {busy ? 'Đang xác nhận…' : result ? 'Ghi nhận lại (không tính trùng)' : 'Xác nhận trích xuất'}
                      </BankPrimaryButton>
                    </div>
                  </div>
                  {result && (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                        {result.text}
                      </div>
                      <BankLinkButton to={`/bank/profiles/${selected.owner.id}`}>
                        Quay lại hồ sơ chi tiết →
                      </BankLinkButton>
                    </div>
                  )}
                </BankSection>
              </>
            ) : (
              <>
                <BankSection
                  title="2. Dữ liệu sẽ được trích xuất"
                  description="Chỉ gồm các nhóm HKD đã cấp quyền trong hồ sơ ủy quyền dữ liệu hiện tại."
                >
                  <p className="m-0 text-sm text-slate-500">
                    {loading ? 'Đang chuẩn bị danh sách hồ sơ...' : 'Chưa chọn hồ sơ cần trích xuất.'}
                  </p>
                </BankSection>

                <BankSection title="3. Xác nhận chi phí">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="m-0 text-3xl font-mono font-bold text-slate-950 dark:text-white">{fmtVND(PRICE)}</p>
                      <p className="mt-1 mb-0 text-sm text-slate-500">
                        Ghi nhận một lượt trích xuất vào biểu phí. Cơ chế chống trùng lặp (Idempotency) đảm bảo không tính phí hai lần.
                      </p>
                    </div>
                    <BankPrimaryButton disabled>
                      <FileOutput size={16} />
                      Xác nhận trích xuất
                    </BankPrimaryButton>
                  </div>
                </BankSection>
              </>
            )}
          </BankSurface>
        </>
      )}

      {selected && (
        <BankMerkleAuditDrawer
          isOpen={auditDrawerOpen}
          onClose={() => setAuditDrawerOpen(false)}
          ownerId={selected.owner.id}
          consentAllowed={Boolean(selected && sharedCount > 0)}
          metricKey="financial_health_score"
          metricName="Hồ sơ ủy quyền tín dụng"
        />
      )}
    </div>
  );
}
