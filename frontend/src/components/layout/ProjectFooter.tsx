const TEAM_MEMBERS = [
  ['Đỗ Thị Hoài Thương', 'Hệ thống thông tin'],
  ['Trần Hải Đức', 'Thị giác máy tính'],
  ['Hồ Minh Dũng', 'Mạng máy tính'],
  ['Bùi Nam Việt', 'Khoa học dữ liệu'],
] as const;

import { LEGAL_REFS } from '../../constants/legal';

interface ProjectFooterProps {
  compact?: boolean;
  dark?: boolean;
}

export default function ProjectFooter({ compact = false, dark = false }: ProjectFooterProps) {
  return (
    <footer
      className={`print:hidden ${
        dark
          ? 'w-full bg-[#070a0f] text-slate-400 border-t border-slate-800/80'
          : 'w-full text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className={`mx-auto w-full ${compact ? 'max-w-7xl px-4 py-4' : 'max-w-6xl px-4 sm:px-8 py-10'}`}>
        <div className={`grid gap-6 ${compact ? 'lg:grid-cols-[1fr_2fr] text-[0.6875rem]' : 'md:grid-cols-[1fr_2fr] text-xs'}`}>
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-display font-bold text-xs flex items-center justify-center">
                BL
              </span>
              <strong className={dark ? 'text-white font-display text-base' : 'text-ink font-display text-sm'}>
                BelieveLedger
              </strong>
            </div>
            <p className="m-0 leading-relaxed">
              Hộ chiếu tín dụng và sổ kế toán số dành cho hộ kinh doanh.
            </p>
            <p className="mt-2 mb-0 font-semibold text-emerald-600 dark:text-emerald-400">
              Dự án tham dự UEL Attacker 2026
            </p>
          </div>

          <div>
            <p className={`mt-0 mb-3 font-bold uppercase tracking-wider ${dark ? 'text-slate-300' : 'text-ink-secondary'}`}>
              Thành viên thực hiện
            </p>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
              {TEAM_MEMBERS.map(([name, specialty]) => (
                <div key={name} className="flex flex-wrap gap-x-1.5 leading-relaxed">
                  <span className={dark ? 'text-slate-200 font-semibold' : 'text-ink font-semibold'}>{name}</span>
                  <span aria-hidden="true">-</span>
                  <span>{specialty}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {!compact && (
          <div className="mt-7 pt-4 border-t border-slate-800 text-[0.6875rem] font-mono leading-relaxed">
            {LEGAL_REFS.FOOTER_COMPLIANCE_LINE}
          </div>
        )}
      </div>
    </footer>
  );
}
