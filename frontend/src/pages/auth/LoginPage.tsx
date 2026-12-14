import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  UserCheck,
  ArrowRight,
  ShieldCheck,
  Award,
  CheckCircle2,
  Moon,
  Sun,
  Building2,
  Landmark,
  FileCheck2,
  Users,
  ChevronDown,
} from 'lucide-react';
import gsap from 'gsap';
import ProjectFooter from '../../components/layout/ProjectFooter';
import { useGSAP } from '@gsap/react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { homeForRole } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';
import {
  AUTH_DEMO_CATEGORIES,
  AUTH_DEMO_PERSONAS,
  type DemoPersona,
} from '../../constants/labels';

const REMEMBERED_EMAIL_KEY = 'believeledger_remembered_email';

export type AuthCategory = 'hkd' | 'bank' | 'mgmt';

export interface RoleTheme {
  category: AuthCategory;
  name: string;
  portalBadge: string;
  portalBadgeCls: string;
  ctaText: string;
  dotCls: string;
  triggerFocusCls: string;
  activeTabCls: string;
  iconCls: string;
  selectedCardCls: string;
  ctaBtnCls: string;
  inputFocusCls: string;
  checkboxAccentCls: string;
}

export const ROLE_THEMES: Record<AuthCategory, RoleTheme> = {
  hkd: {
    category: 'hkd',
    name: 'Hộ Kinh Doanh',
    portalBadge: 'Cổng Xác Thực • Hộ Kinh Doanh',
    portalBadgeCls: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300',
    ctaText: 'Đăng nhập với vai trò Hộ kinh doanh',
    dotCls: 'bg-emerald-500',
    triggerFocusCls: 'focus:ring-emerald-500/20 focus:border-emerald-500',
    activeTabCls: 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs',
    iconCls: 'text-emerald-600 dark:text-emerald-400',
    selectedCardCls: 'bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs',
    ctaBtnCls: 'bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 shadow-emerald-950/20',
    inputFocusCls: 'focus:border-emerald-600 focus:ring-emerald-600/15',
    checkboxAccentCls: 'accent-emerald-600 text-emerald-600 focus:ring-emerald-500',
  },
  bank: {
    category: 'bank',
    name: 'Ngân Hàng',
    portalBadge: 'Cổng Xác Thực • Đối Tác Tín Dụng',
    portalBadgeCls: 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300',
    ctaText: 'Đăng nhập với vai trò Cán bộ Tín dụng',
    dotCls: 'bg-sky-600 dark:bg-sky-400',
    triggerFocusCls: 'focus:ring-sky-600/20 focus:border-sky-600',
    activeTabCls: 'bg-white dark:bg-slate-800 text-sky-800 dark:text-sky-300 shadow-xs',
    iconCls: 'text-sky-700 dark:text-sky-400',
    selectedCardCls: 'bg-sky-50/90 dark:bg-sky-950/60 border-sky-600 ring-2 ring-sky-600/20 shadow-xs',
    ctaBtnCls: 'bg-gradient-to-r from-[#0c4a6e] to-slate-800 hover:from-[#082f49] hover:to-slate-900 shadow-sky-950/30',
    inputFocusCls: 'focus:border-sky-700 focus:ring-sky-700/15',
    checkboxAccentCls: 'accent-sky-700 text-sky-700 focus:ring-sky-600',
  },
  mgmt: {
    category: 'mgmt',
    name: 'Quản Lý & Thuế',
    portalBadge: 'Cổng Xác Thực • Cơ Quan Thuế & Quản Trị',
    portalBadgeCls: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300',
    ctaText: 'Đăng nhập với vai trò Cán bộ Thuế / Quản trị',
    dotCls: 'bg-amber-600 dark:bg-amber-400',
    triggerFocusCls: 'focus:ring-amber-600/20 focus:border-amber-600',
    activeTabCls: 'bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 shadow-xs',
    iconCls: 'text-amber-700 dark:text-amber-400',
    selectedCardCls: 'bg-amber-50/90 dark:bg-amber-950/60 border-amber-600 ring-2 ring-amber-600/20 shadow-xs',
    ctaBtnCls: 'bg-gradient-to-r from-[#92400e] to-amber-900 hover:from-[#78350f] hover:to-amber-950 shadow-amber-950/30',
    inputFocusCls: 'focus:border-amber-700 focus:ring-amber-700/15',
    checkboxAccentCls: 'accent-amber-700 text-amber-700 focus:ring-amber-600',
  },
};

export default function LoginPage() {
  const [email, setEmail] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
  });
  const [activeCategory, setActiveCategory] = useState<AuthCategory>('hkd');
  const currentTheme = ROLE_THEMES[activeCategory];
  const [selectedDemoId, setSelectedDemoId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  // GSAP Motion Choreography
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          noReduce: '(prefers-reduced-motion: no-preference)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { reduce } = context.conditions!;

          if (reduce) {
            gsap.set('.auth-reveal-left', { opacity: 1, x: 0 });
            gsap.set('.auth-reveal-right', { opacity: 1, y: 0, scale: 1 });
            gsap.set('.auth-stagger-item', { opacity: 1, y: 0 });
            return;
          }

          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

          tl.fromTo(
            '.auth-reveal-left',
            { opacity: 0, x: -25 },
            { opacity: 1, x: 0, duration: 0.7 }
          )
            .fromTo(
              '.auth-reveal-right',
              { opacity: 0, y: 20, scale: 0.98 },
              { opacity: 1, y: 0, scale: 1, duration: 0.6 },
              '-=0.4'
            )
            .fromTo(
              '.auth-stagger-item',
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.35, stagger: 0.05 },
              '-=0.3'
            );
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || activeRequestRef.current) return;
    activeRequestRef.current = true;
    setError('');
    setLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
      const res = await login(email.trim(), password);
      navigate(homeForRole(res.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin xác thực.');
    } finally {
      setLoading(false);
      activeRequestRef.current = false;
    }
  };

  const handleQuickDemo = async (demo: DemoPersona) => {
    if (loading || activeRequestRef.current) return;
    activeRequestRef.current = true;
    setActiveCategory(demo.category);
    setSelectedDemoId(demo.id);
    setEmail(demo.email);
    setPassword(demo.password);
    setError('');
    setLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, demo.email);
      }
      const res = await login(demo.email, demo.password);
      navigate(homeForRole(res.role));
    } catch {
      setError(`Không thể tự động đăng nhập tài khoản demo (${demo.email}).`);
    } finally {
      setLoading(false);
      activeRequestRef.current = false;
    }
  };

  const activePersonas = AUTH_DEMO_PERSONAS.filter((p) => p.category === activeCategory);
  const selectedDemo = AUTH_DEMO_PERSONAS.find((p) => p.id === selectedDemoId) || null;

  const getPersonaIcon = (role: DemoPersona['role']) => {
    switch (role) {
      case 'hkd':
        return Building2;
      case 'bank':
        return Landmark;
      case 'tax':
        return FileCheck2;
      case 'admin':
        return ShieldCheck;
      default:
        return Users;
    }
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen min-h-dvh w-full flex flex-col justify-between bg-slate-50 dark:bg-[#06090e] text-slate-900 dark:text-slate-100 relative overflow-x-clip selection:bg-emerald-500 selection:text-white"
    >
      {/* Background Ambient Glow Container (strictly contained to prevent vertical scroll spillover) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-500/10 dark:bg-teal-500/5 rounded-full blur-3xl translate-y-1/2" />
      </div>

      {/* Top Floating Navigation Header */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between z-10">
        <Link
          to="/"
          className="flex items-center gap-3 no-underline group active:scale-[0.98] transition-transform"
          aria-label="Trở về trang chủ BelieveLedger"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-display font-extrabold text-base flex items-center justify-center shadow-md shadow-emerald-700/20 group-hover:scale-105 transition-transform duration-150">
            BL
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-slate-900 dark:text-slate-100 text-base tracking-tight leading-none">
              Believe<span className="text-emerald-700 dark:text-emerald-400">Ledger</span>
            </span>
            <span className="text-[0.625rem] font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase mt-1 font-mono tabular-nums">
              Fintech Platform • {LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-xs transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.95] cursor-pointer"
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            title={`Chuyển sang giao diện ${resolvedTheme === 'dark' ? 'Sáng' : 'Tối'}`}
          >
            {resolvedTheme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} className="text-slate-700" />}
          </button>

          <Link
            to="/register"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-xs transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] no-underline"
          >
            Đăng ký HKD
            <ArrowRight size={13} />
          </Link>
        </div>
      </header>

      {/* Main Form Split Container */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 my-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          
          {/* Left Column: FinTech Identity & Multi-Persona Model Showcase Card */}
          <div className="auth-reveal-left hidden lg:flex lg:col-span-5 flex-col justify-between p-8 rounded-[2rem] bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-100/80 dark:from-[#06241b] dark:via-[#091e1d] dark:to-[#041611] text-slate-900 dark:text-white border border-emerald-200/80 dark:border-emerald-500/30 shadow-lg dark:shadow-2xl relative overflow-hidden">
            {/* Background Decorative Circles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute -right-20 -bottom-20 w-64 h-64 rounded-full border border-emerald-500/10 dark:border-emerald-500/15" />
              <div className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full border border-teal-500/15 dark:border-teal-500/20" />
            </div>

            <div className="relative z-10 space-y-6">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-400/10 border border-emerald-300/80 dark:border-emerald-400/30 text-emerald-800 dark:text-emerald-300 text-[0.6875rem] font-bold uppercase tracking-widest">
                <Building2 size={13} className="text-emerald-600 dark:text-emerald-400" />
                Hạ tầng dữ liệu tín dụng chuẩn ngân hàng
              </div>

              {/* 2-Line Hero Iron Rule */}
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight leading-tight text-slate-900 dark:!text-white m-0 [text-wrap:balance]">
                  Chuẩn hóa Dòng tiền. <br />
                  <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
                    Tạo hồ sơ thẩm định tín chấp cho hộ kinh doanh.
                  </span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 [text-wrap:pretty]">
                  Chuyển hóa dữ liệu hóa đơn và sao kê thành Hộ Chiếu Tín Dụng chuẩn ngân hàng & tự động lập Sổ Kế Toán S1a/S2a theo {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR} & {LEGAL_REFS.SHORT.RES_198_SHORT}.
                </p>
              </div>

              {/* Micro Data Visual Cards - Authentic, No Fake Scores */}
              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border border-emerald-200 dark:border-emerald-400/30 shrink-0">
                      <Award size={20} />
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-900 dark:text-white">Hộ Chiếu Tín Dụng Số</span>
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">5 Trụ cột FHS • Đánh giá rủi ro dòng tiền thực</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[0.625rem] font-bold bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30 shrink-0 font-mono tabular-nums">
                    {LEGAL_REFS.SHORT.LAW_32_SHORT}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center border border-teal-200 dark:border-teal-400/30 shrink-0">
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-900 dark:text-white">Toàn vẹn Dữ liệu SHA-256</span>
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Nguồn cấp 1-2 • {LEGAL_REFS.SHORT.DATA_PROTECTION_DECREE_SHORT}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[0.625rem] font-bold bg-teal-50 dark:bg-teal-500/20 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-400/30 shrink-0">
                    Open API
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center border border-amber-200 dark:border-amber-400/30 shrink-0">
                      <FileCheck2 size={20} />
                    </div>
                    <div>
                      <span className="text-xs font-bold block text-slate-900 dark:text-white">Sổ Kế Toán S1a & S2a</span>
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Phân định ngưỡng <span className="font-mono tabular-nums">1</span> tỷ • {LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[0.625rem] font-bold bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-400/30 shrink-0">
                    Bãi bỏ thuế khoán
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Trust Pillars */}
            <div className="relative z-10 pt-6 border-t border-slate-200 dark:border-white/15 flex items-center justify-between text-[0.6875rem] text-slate-500 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" />
                {LEGAL_REFS.SHORT.LAW_32_SHORT}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" />
                {LEGAL_REFS.SHORT.RES_198_SHORT} & {LEGAL_REFS.SHORT.DECREE_141_SHORT}
              </span>
            </div>
          </div>

          {/* Right Column: Double-Bezel Form Container */}
          <div className="auth-reveal-right lg:col-span-7 flex flex-col justify-center">
            {/* Outer Hardware Shell */}
            <div className="p-2 sm:p-2.5 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-xl backdrop-blur-md">
              {/* Inner Concentric Core */}
              <div className="p-6 sm:p-8 rounded-[calc(2rem-0.625rem)] bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 shadow-xs space-y-5">
                
                {/* Header */}
                <div className="space-y-1.5">
                  <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md border text-[0.6875rem] font-bold tracking-wide uppercase ${currentTheme.portalBadgeCls}`}>
                    {currentTheme.portalBadge}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-slate-100 tracking-tight m-0 [text-wrap:balance]">
                    Đăng nhập hệ thống
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 m-0 [text-wrap:pretty]">
                    Truy cập trang tổng quan quản trị dòng tiền, hộ chiếu tín dụng và đối soát thuế.
                  </p>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="p-3.5 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 flex items-start gap-2.5 animate-shake">
                    <span className="font-bold shrink-0">Lỗi:</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Quick Role Demo Selector as an Anti-Slop Dropdown Menu */}
                <div className="auth-stagger-item relative z-20 space-y-1.5 pt-1" ref={dropdownRef}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <UserCheck size={13} className={currentTheme.iconCls} />
                      Tài khoản demo thử nghiệm nhanh
                    </span>
                    <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500">Đăng nhập mẫu theo vai trò</span>
                  </div>

                  {/* Dropdown Trigger Button */}
                  <button
                    id="demo-dropdown-trigger"
                    type="button"
                    aria-label="Tài khoản demo thử nghiệm nhanh"
                    aria-haspopup="menu"
                    aria-expanded={isDropdownOpen}
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-between gap-2 shadow-xs transition-colors duration-150 cursor-pointer focus:outline-none focus:ring-2 ${currentTheme.triggerFocusCls}`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${currentTheme.dotCls}`} />
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {selectedDemo
                          ? `${selectedDemo.name} (${selectedDemo.email})`
                          : 'Chọn tài khoản mẫu để đăng nhập tức thì...'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[0.625rem] px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        8 vai trò
                      </span>
                      <ChevronDown
                        size={15}
                        className={`text-slate-400 dark:text-slate-500 transition-transform duration-200 ${
                          isDropdownOpen ? `rotate-180 ${currentTheme.iconCls}` : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Dropdown Menu Popover */}
                  {isDropdownOpen && (
                    <div
                      role="menu"
                      aria-orientation="vertical"
                      aria-labelledby="demo-dropdown-trigger"
                      className="absolute top-full left-0 right-0 mt-1.5 z-30 p-2.5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/90 shadow-xl space-y-2 backdrop-blur-md"
                    >
                      {/* Segmented Tabs inside Menu */}
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                        {AUTH_DEMO_CATEGORIES.map((cat) => (
                          <button
                            key={cat.key}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCategory(cat.key);
                            }}
                            className={`py-1.5 px-2 text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 border-none ${
                              activeCategory === cat.key
                                ? ROLE_THEMES[cat.key].activeTabCls
                                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            <span>{cat.label}</span>
                            <span className="text-[0.625rem] px-1.5 py-0.2 rounded-full bg-slate-200/70 dark:bg-slate-700 font-semibold text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                              {cat.count}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Personas List inside Menu */}
                      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                        {activePersonas.map((demo) => {
                          const Icon = getPersonaIcon(demo.role);
                          const isSelected = selectedDemoId === demo.id;
                          return (
                            <button
                              key={demo.id}
                              role="menuitem"
                              type="button"
                              data-testid={`demo-persona-${demo.id}`}
                              disabled={loading}
                              onClick={() => {
                                setIsDropdownOpen(false);
                                handleQuickDemo(demo);
                              }}
                              className={`w-full p-2.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1 ${
                                isSelected
                                  ? currentTheme.selectedCardCls
                                  : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/90 dark:hover:bg-slate-800/80'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                                  <Icon size={14} className={`shrink-0 ${currentTheme.iconCls}`} />
                                  {demo.name}
                                </span>
                                <span className={`text-[0.5625rem] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${demo.badgeCls}`}>
                                  {demo.badge}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[0.6875rem] text-slate-500 dark:text-slate-400">
                                <span className="truncate max-w-[200px] sm:max-w-xs">{demo.desc}</span>
                                <span className="text-[0.625rem] font-medium text-slate-400 dark:text-slate-500 shrink-0 ml-2 font-mono tabular-nums">
                                  {demo.email}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
                  <div className="auth-stagger-item space-y-1">
                    <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Email đăng nhập
                    </label>
                    <div className="relative flex items-center">
                      <Mail size={16} className="absolute left-3.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
                      <input
                        id="login-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        placeholder="ten@hokinhdoanh.vn"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full min-h-[44px] pl-10 pr-4 py-2 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden ${currentTheme.inputFocusCls} focus:ring-3 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium`}
                        required
                      />
                    </div>
                  </div>

                  <div className="auth-stagger-item space-y-1">
                    <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Mật khẩu
                    </label>
                    <div className="relative flex items-center">
                      <Lock size={16} className="absolute left-3.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full min-h-[44px] pl-10 pr-11 py-2 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden ${currentTheme.inputFocusCls} focus:ring-3 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium`}
                        required
                      />
                      <button
                        type="button"
                        className="absolute right-3.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer border-none bg-transparent rounded-lg"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Checkbox */}
                  <div className="auth-stagger-item flex items-center justify-between pt-0.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className={`w-4 h-4 rounded-sm border-slate-300 dark:border-slate-700 cursor-pointer ${currentTheme.checkboxAccentCls}`}
                      />
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                        Ghi nhớ tài khoản đăng nhập
                      </span>
                    </label>
                  </div>

                  {/* Primary CTA */}
                  <div className="auth-stagger-item pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className={`group w-full min-h-[48px] inline-flex items-center justify-between px-5 py-2.5 text-white font-bold text-sm rounded-xl shadow-md transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer border-none disabled:opacity-60 ${currentTheme.ctaBtnCls}`}
                    >
                      <span className="flex items-center gap-2">
                        {loading && <RefreshCw size={16} className="animate-spin" />}
                        {loading ? 'Đang xác thực bảo mật…' : currentTheme.ctaText}
                      </span>
                      <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 group-hover:bg-white/30 transition-[transform,background-color] duration-150 shrink-0">
                        <ArrowRight size={14} />
                      </div>
                    </button>
                  </div>
                </form>

                {/* Footer Switch */}
                <div className="auth-stagger-item text-center pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0 [text-wrap:pretty]">
                    Chưa có tài khoản Hộ kinh doanh?{' '}
                    <Link
                      to="/register"
                      className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-bold no-underline inline-flex items-center gap-1 ml-1"
                    >
                      Đăng ký ngay
                      <ArrowRight size={12} />
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ProjectFooter compact />
    </div>
  );
}
