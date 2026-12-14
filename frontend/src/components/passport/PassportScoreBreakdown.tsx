import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import TrustBadge from '../trust/TrustBadge';
import type { PerMetricTrustResponse } from '../../api/client';
import {
  PASSPORT_INDICATOR_LABELS,
  getCreditRatingTier,
  INDICATOR_KEYS,
  INDICATOR_WEIGHTS,
} from '../../constants/labels';

export { INDICATOR_KEYS, INDICATOR_WEIGHTS };

interface PassportScoreBreakdownProps {
  radarData: Array<{ subject: string; score: number }>;
  pillarScores: number[];
  isDark: boolean;
  onOpenAudit: (key: string) => void;
  perMetricTrust?: PerMetricTrustResponse | null;
}

export const PassportScoreBreakdown: React.FC<PassportScoreBreakdownProps> = ({
  radarData,
  pillarScores,
  isDark,
  onOpenAudit,
  perMetricTrust,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
      <div className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-800/80 pb-3">
        <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0">
          5 Nhóm Chỉ Báo Tín Dụng Cốt Lõi
        </h3>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          Chuẩn Thẩm Định Ngân Hàng
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 w-full h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="75%">
              <PolarGrid stroke={isDark ? '#334155' : '#e2e8f0'} />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 600 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                stroke={isDark ? '#475569' : '#cbd5e1'}
                tick={false}
                axisLine={false}
              />
              <RechartsTooltip
                formatter={(v, name) => [`${v}/100`, name === 'benchmark' ? 'Chuẩn ngành tham chiếu' : 'Điểm chỉ số']}
                contentStyle={{
                  background: isDark ? '#111827' : '#ffffff',
                  border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                  borderRadius: '10px',
                  fontSize: '11px',
                  color: isDark ? '#f8fafc' : '#0f172a',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                }}
              />
              <Radar
                name="Chuẩn tham chiếu (65)"
                dataKey="benchmark"
                stroke={isDark ? '#475569' : '#94a3b8'}
                strokeDasharray="3 3"
                fill="none"
                fillOpacity={0}
              />
              <Radar
                name="Chỉ số tín dụng"
                dataKey="score"
                stroke="#047857"
                fill="#047857"
                fillOpacity={isDark ? 0.45 : 0.35}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-7 w-full overflow-x-auto overscroll-x-contain touch-pan-y border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[0.625rem]">
                <th className="p-2.5 pl-3.5">Trụ cột đánh giá</th>
                <th className="p-2.5 text-center w-16">Trọng số</th>
                <th className="p-2.5 text-center w-20">Điểm / 100</th>
                <th className="p-2.5 text-center min-w-[125px]">Đánh giá</th>
                <th className="p-2.5 pr-3.5 text-right min-w-[140px]">Mỏ neo & Con dấu số</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {INDICATOR_KEYS.map((key, idx) => {
                const score = pillarScores[idx];
                const metricTrust = perMetricTrust?.metrics?.[key];
                const tier = (metricTrust?.tier || '3') as '1A' | '1B' | '2' | '3';
                const trustScoreVal = metricTrust?.score;
                return (
                  <tr key={key} className="hover:bg-slate-50 dark:hover:bg-slate-800/80 text-xs">
                    <td className="p-2.5 pl-3.5 font-semibold text-slate-900 dark:text-slate-100">
                      {PASSPORT_INDICATOR_LABELS[key] || key}
                    </td>
                    <td className="p-2.5 text-center text-slate-500 dark:text-slate-400 font-mono">
                      {INDICATOR_WEIGHTS[key]}
                    </td>
                    <td className="p-2.5 text-center tabular-nums font-bold font-mono">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded font-bold ${
                          score >= 75
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : score >= 50
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {score}
                      </span>
                    </td>
                    <td className="p-2.5 text-center whitespace-nowrap">
                      {(() => {
                        const tierMeta = getCreditRatingTier(score);
                        const compactLabel =
                          tierMeta.grade === 'A'
                            ? 'Hạng A · Tín nhiệm cao'
                            : tierMeta.grade === 'B'
                            ? 'Hạng B · Đạt chuẩn'
                            : tierMeta.grade === 'C'
                            ? 'Hạng C · Theo dõi'
                            : 'Hạng D · Rủi ro';
                        return (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold border whitespace-nowrap ${tierMeta.colorClasses}`}
                          >
                            {compactLabel}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="p-2.5 pr-3.5 text-right">
                      <TrustBadge
                        tier={tier}
                        score={trustScoreVal}
                        metricKey={key}
                        metricName={PASSPORT_INDICATOR_LABELS[key]}
                        size="xs"
                        showActionHint={true}
                        onClick={() => onOpenAudit(key)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PassportScoreBreakdown;
