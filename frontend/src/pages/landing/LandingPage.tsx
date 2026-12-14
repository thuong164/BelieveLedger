import { useRef, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  Store,
  Landmark,
  ShieldCheck,
  SlidersHorizontal,
  ArrowRight,
  CheckCircle2,
  Scale,
  UserCheck,
  Award,
  RefreshCw,
  Activity,
  Menu,
  X,
  Database,
  Cpu,
  FileCheck,
  ShieldAlert,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { homeForRole, fmtVND } from '../../utils/format';
import ProjectFooter from '../../components/layout/ProjectFooter';
import { LEGAL_REFS } from '../../constants/legal';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const DEMO_ACCOUNTS = {
  hkd: {
    email: 'demo-hkd@believeledger.vn',
    password: 'password123',
    role: 'hkd',
    name: 'Hộ Kinh Doanh Cà Phê Xanh',
    target: '/dashboard',
    badge: 'Dành Cho Hộ Kinh Doanh',
    desc: 'Quy trình nạp sao kê ngân hàng, đối soát phân loại tự động, kết xuất Sổ S1a-HKD và đóng gói hộ chiếu tín dụng.',
    features: [
      `Ghi sổ tự động ${LEGAL_REFS.FORM_S1A_SHORT} (${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR})`,
      `Giám sát ngưỡng doanh thu ${LEGAL_REFS.TAX_THRESHOLD_1B} (${LEGAL_REFS.DECREE_141_2026})`,
      'Hộ chiếu tín dụng 5 nhóm chỉ báo tài chính trung lập',
      'Kiểm tra sức chịu đựng dòng tiền theo nhiều kịch bản',
    ],
  },
  bank: {
    email: 'demo-vcb@believeledger.vn',
    password: 'password123',
    role: 'bank',
    name: 'Vietcombank',
    target: '/bank',
    badge: 'Dành Cho Ngân Hàng',
    desc: 'Tiếp nhận hồ sơ tài chính chia sẻ từ HKD, thẩm định 5 nhóm chỉ số tín dụng, kiểm tra độ tin cậy dữ liệu gốc.',
    features: [
      'Truy cập hồ sơ hộ chiếu tín dụng có ủy quyền',
      'Đánh giá chỉ số rủi ro & đệm tiền mặt thực tế',
      'Kiểm tra nguồn gốc dữ liệu theo 3 cấp',
      'Trích xuất JSON chuẩn hóa phục vụ hệ thống ngân hàng lõi',
    ],
  },
  tax: {
    email: 'demo-tax@believeledger.vn',
    password: 'password123',
    role: 'tax',
    name: 'Cơ Quan Thuế',
    target: '/tax',
    badge: 'Dành Cho Cơ Quan Thuế',
    desc: 'Xem báo cáo doanh thu S1a-HKD được chia sẻ, theo dõi mức độ tuân thủ và chỉ số sẵn sàng quyết toán thuế.',
    features: [
      'Sổ chi tiết doanh thu S1a-HKD theo Thông tư 152/2025/TT-BTC',
      'Theo dõi mức độ sẵn sàng tuân thủ thuế & HĐĐT',
      'Phát hiện sớm giao dịch bất thường & rủi ro hóa đơn',
      'Thống kê vĩ mô theo khu vực và phân khúc ngành nghề',
    ],
  },
};

const SIMULATION_PRESETS = {
  normal: {
    name: 'Vận hành chuẩn (Cấp 1+2)',
    score: 82,
    rating: 'Hạng A (Tín nhiệm cao)',
    safeLimit: 250_000_000,
    monthlyCapacity: 28_500_000,
    cashBuffer: '3.8 tháng',
    stability: 85,
    liquidity: 88,
    efficiency: 78,
    discipline: 90,
    trustTier: 'Cấp 1 & 2 (Đối soát qua API mở và hóa đơn điện tử)',
    statusText: 'Đạt chuẩn sơ bộ để ngân hàng tiếp nhận thẩm định; đề xuất hạn mức tham khảo 250 triệu VNĐ.',
  },
  shock: {
    name: 'Sốc doanh thu (-20%)',
    score: 64,
    rating: 'Hạng B (Khá)',
    safeLimit: 140_000_000,
    monthlyCapacity: 16_200_000,
    cashBuffer: '2.1 tháng',
    stability: 60,
    liquidity: 65,
    efficiency: 62,
    discipline: 85,
    trustTier: 'Cấp 1 & 2 (Đã kiểm tra sức chịu đựng dòng tiền)',
    statusText: 'Dòng tiền có đệm an toàn chịu được cú sốc 2 tháng; đề xuất hạn mức tham khảo sau sốc: 140 triệu VNĐ.',
  },
  tier3: {
    name: 'Tự tải tệp CSV (Cấp 3)',
    score: 51,
    rating: 'Hạng C (Tham khảo)',
    safeLimit: 50_000_000,
    monthlyCapacity: 8_000_000,
    cashBuffer: '1.2 tháng',
    stability: 45,
    liquidity: 50,
    efficiency: 55,
    discipline: 60,
    trustTier: 'Cấp 3 (Chưa xác thực qua API mở của ngân hàng)',
    statusText: 'Cần bổ sung ủy quyền kết nối API mở của ngân hàng hoặc hóa đơn điện tử để nâng độ tin cậy.',
  },
};

export default function LandingPage() {
  const { user, login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [loggingInRole, setLoggingInRole] = useState<string | null>(null);
  const [demoError, setDemoError] = useState('');
  const [simPreset, setSimPreset] = useState<'normal' | 'shock' | 'tier3'>('normal');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);
  const scoreNumRef = useRef<HTMLSpanElement>(null);
  const currentScoreRef = useRef(82);

  const sim = SIMULATION_PRESETS[simPreset];

  // GSAP Animation Integration với MatchMedia & ScrollTrigger 60fps
  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 769px)',
          isMobile: '(max-width: 768px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { reduceMotion } = context.conditions!;

          if (reduceMotion) {
            gsap.set(
              '.landing-badge, .landing-title, .landing-subtitle, .landing-hero-actions, .gsap-stat-card, .demo-card, .workflow-card, .testimonial-card',
              { opacity: 1, y: 0, clearProps: 'all' }
            );
            return;
          }

          // 1. Hero Stagger Entrance với Easing Expo Out siêu mượt
          const heroTl = gsap.timeline({
            defaults: { ease: 'expo.out' },
          });

          heroTl
            .fromTo(
              '.landing-badge',
              { y: -16, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.7 }
            )
            .fromTo(
              '.landing-title',
              { y: 24, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.8 },
              '-=0.5'
            )
            .fromTo(
              '.landing-subtitle',
              { y: 16, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.7 },
              '-=0.55'
            )
            .fromTo(
              '.landing-hero-actions',
              { y: 16, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.65 },
              '-=0.5'
            )
            .fromTo(
              '.gsap-stat-card',
              { y: 20, opacity: 0, scale: 0.96 },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.6,
                stagger: 0.08,
                ease: 'back.out(1.4)',
                clearProps: 'all',
              },
              '-=0.4'
            );

          // 2. ScrollTrigger Batch reveals cho các thẻ với GPU promotion & overwrite auto
          ScrollTrigger.batch('.demo-card, .workflow-card, .testimonial-card', {
            interval: 0.08,
            batchMax: 4,
            onEnter: (batch) => {
              gsap.fromTo(
                batch,
                { opacity: 0, y: 28, scale: 0.98 },
                {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.6,
                  stagger: 0.08,
                  ease: 'power3.out',
                  overwrite: 'auto',
                  clearProps: 'opacity,transform',
                }
              );
            },
            start: 'top 90%',
            once: true,
          });
        }
      );

      return () => {
        mm.revert();
        ScrollTrigger.getAll().forEach((t) => t.kill());
      };
    },
    { scope: containerRef }
  );

  // Kinetic Simulator Preset Switcher - 60fps Hardware Accelerated
  const handlePresetChange = contextSafe((newPreset: 'normal' | 'shock' | 'tier3') => {
    setSimPreset(newPreset);
    const target = SIMULATION_PRESETS[newPreset];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Kinetic Score Counter Interpolation
    if (scoreNumRef.current) {
      if (reduceMotion) {
        scoreNumRef.current.innerText = target.score.toString();
        currentScoreRef.current = target.score;
      } else {
        const startScore = currentScoreRef.current;
        const countObj = { val: startScore };
        gsap.to(countObj, {
          val: target.score,
          duration: 0.55,
          ease: 'power2.out',
          overwrite: 'auto',
          onUpdate: () => {
            if (scoreNumRef.current) {
              scoreNumRef.current.innerText = Math.round(countObj.val).toString();
            }
          },
          onComplete: () => {
            currentScoreRef.current = target.score;
          },
        });

        // Haptic score card bounce
        gsap.fromTo(
          '.score-badge-box',
          { scale: 0.93 },
          { scale: 1, duration: 0.45, ease: 'back.out(2)', overwrite: 'auto' }
        );
      }
    }

    // 2. Kinetic Smooth Progress Bars with zero CSS transition interference
    if (reduceMotion) {
      gsap.set('.bar-stability', { width: `${target.stability}%` });
      gsap.set('.bar-liquidity', { width: `${target.liquidity}%` });
      gsap.set('.bar-efficiency', { width: `${target.efficiency}%` });
      gsap.set('.bar-discipline', { width: `${target.discipline}%` });
    } else {
      gsap.to('.bar-stability', {
        width: `${target.stability}%`,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to('.bar-liquidity', {
        width: `${target.liquidity}%`,
        duration: 0.55,
        delay: 0.03,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to('.bar-efficiency', {
        width: `${target.efficiency}%`,
        duration: 0.55,
        delay: 0.06,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to('.bar-discipline', {
        width: `${target.discipline}%`,
        duration: 0.55,
        delay: 0.09,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  });

  const handleDemoLogin = async (roleKey: 'hkd' | 'bank' | 'tax') => {
    setLoggingInRole(roleKey);
    setDemoError('');
    const target = DEMO_ACCOUNTS[roleKey];
    try {
      await login(target.email, target.password);
      navigate(target.target);
    } catch {
      setDemoError(
        `Tài khoản demo (${target.email}) chưa sẵn sàng hoặc máy chủ chưa phản hồi. Vui lòng kiểm tra backend và thử lại.`
      );
    } finally {
      setLoggingInRole(null);
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full min-h-screen block relative overflow-x-clip bg-slate-50 dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100 selection:bg-emerald-500/20 selection:text-emerald-900 dark:selection:text-emerald-300"
    >
      {/* Background Ambient Glow */}
      <div className="landing-ambient-glow" aria-hidden="true" />

      {/* ── Navigation Header (Smart Dynamic Sticky Bar) ─────────────────────────────── */}
      <header
        className={`sticky top-0 z-50 w-full transition-[background-color,border-color,box-shadow] duration-300 ${
          isScrolled
            ? 'bg-white/95 dark:bg-[#0b0f17]/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/90 py-2.5 shadow-xs dark:shadow-black/20'
            : 'bg-white/70 dark:bg-[#0b0f17]/70 backdrop-blur-sm border-b border-slate-200/60 dark:border-slate-800/60 py-3.5'
        } px-4 sm:px-8 flex items-center justify-between`}
      >
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 no-underline m-0 p-0 border-0 group">
            <span className="w-9 h-9 rounded-xl bg-emerald-600 dark:bg-emerald-600 text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              BL
            </span>
            <div>
              <strong className="text-base sm:text-lg text-slate-900 dark:text-slate-100 font-display font-bold block leading-tight tracking-tight">
                BelieveLedger
              </strong>
              <span className="text-[0.6875rem] font-mono text-emerald-700 dark:text-emerald-400 block font-medium">
                Tài chính mở • TT 152
              </span>
            </div>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-400">
          <a
            href="#interactive-preview"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors no-underline py-1"
          >
            Thử nghiệm trực tiếp
          </a>
          <a
            href="#demo-portals"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors no-underline py-1"
          >
            3 Cổng Vai Trò
          </a>
          <a
            href="#architecture"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors no-underline py-1"
          >
            Quy Trình 4 Bước
          </a>
          <a
            href="#trust-tiers"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors no-underline py-1"
          >
            Phân cấp độ tin cậy
          </a>
          <a
            href="#compliance"
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors no-underline py-1"
          >
            Pháp Lý 2026
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Light / Dark Theme Toggle Capsule Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold active:scale-95 transition-[color,background-color,border-color,box-shadow,transform] duration-150 shadow-2xs hover:shadow-xs cursor-pointer group shrink-0"
            aria-label={resolvedTheme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            title={resolvedTheme === 'dark' ? 'Chế độ Sáng (Light Mode)' : 'Chế độ Tối (Dark Mode)'}
          >
            {resolvedTheme === 'dark' ? (
              <>
                <Sun size={15} className="text-amber-400 group-hover:rotate-45 transition-transform duration-300 shrink-0" />
                <span className="text-[11px] font-medium text-slate-300">Sáng</span>
              </>
            ) : (
              <>
                <Moon size={15} className="text-indigo-600 group-hover:-rotate-12 transition-transform duration-300 shrink-0" />
                <span className="text-[11px] font-medium text-slate-700">Tối</span>
              </>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Refined User Profile Pill */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <span className="w-5 h-5 rounded-full bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                  {user.full_name?.charAt(0) || 'U'}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[130px] lg:max-w-[180px]">
                  {user.full_name}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-medium uppercase shrink-0">
                  {user.role === 'hkd' ? 'Hộ kinh doanh' : user.role === 'bank' ? 'Ngân hàng' : 'Thuế'}
                </span>
              </div>

              <Link
                to={homeForRole(user.role)}
                className="group inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] shadow-xs no-underline shrink-0"
              >
                <span>Vào trang tổng quan</span>
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform shrink-0">
                  <ArrowRight size={11} />
                </span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-3.5 sm:px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold rounded-full border border-slate-200 dark:border-slate-800 transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] no-underline"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="group inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] shadow-xs no-underline"
              >
                <span>Đăng ký Hộ Kinh Doanh</span>
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform shrink-0">
                  <ArrowRight size={11} />
                </span>
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-none bg-transparent"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileNavOpen && (
        <div className="lg:hidden bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-2 z-40 sticky top-[58px] shadow-lg animate-in fade-in duration-200">
          <a
            href="#interactive-preview"
            className="text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 no-underline"
            onClick={() => setMobileNavOpen(false)}
          >
            Thử nghiệm trực tiếp
          </a>
          <a
            href="#demo-portals"
            className="text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 no-underline"
            onClick={() => setMobileNavOpen(false)}
          >
            3 Cổng Vai Trò
          </a>
          <a
            href="#architecture"
            className="text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 no-underline"
            onClick={() => setMobileNavOpen(false)}
          >
            Quy Trình 4 Bước
          </a>
          <a
            href="#trust-tiers"
            className="text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 no-underline"
            onClick={() => setMobileNavOpen(false)}
          >
            Phân cấp độ tin cậy
          </a>
          <a
            href="#compliance"
            className="text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 no-underline"
            onClick={() => setMobileNavOpen(false)}
          >
            Pháp Lý 2026
          </a>

          {/* Mobile Theme Toggle Row */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60 mt-1 px-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Giao diện:</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun size={14} className="text-amber-400" />
                  <span>Chế độ Sáng</span>
                </>
              ) : (
                <>
                  <Moon size={14} className="text-slate-700" />
                  <span>Chế độ Tối</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Main Landmark ───────────────────────────────────────────────────────────── */}
      <main id="main-content" className="w-full">
        {/* ── Section 1: Hero Section (2-Line Iron Rule & Double-Bezel Specs) ─ */}
        <section aria-label="Giới thiệu nền tảng và khung pháp lý" className="w-full block bg-gradient-to-b from-white via-slate-50/50 to-slate-100/60 dark:from-[#0b0f17] dark:via-[#111827] dark:to-[#0b0f17] pt-14 sm:pt-24 pb-20 sm:pb-32 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Eyebrow Tag */}
          <div className="landing-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-mono font-semibold tracking-[0.2em] uppercase bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 mb-6 shadow-2xs mx-auto">
            <Award size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Tài chính mở • Hộ chiếu tín dụng số</span>
          </div>

          {/* 2-Line Hero Iron Rule */}
          <h1 className="landing-title text-3xl sm:text-5xl lg:text-6xl font-extrabold font-display text-slate-900 dark:text-slate-100 tracking-tight leading-[1.15] mb-6 max-w-4xl mx-auto [text-wrap:balance]">
            Hộ Chiếu Tín Dụng Trung Lập &<br className="hidden sm:inline" /> Sổ Kế Toán Số Cho Hộ Kinh Doanh
          </h1>

          <p className="landing-subtitle max-w-2xl mx-auto text-sm sm:text-base text-slate-600 dark:text-slate-400 mb-10 leading-relaxed font-normal [text-wrap:pretty]">
            Hạ tầng dữ liệu tài chính đa nguồn theo Thông tư 152/2025/TT-BTC, tạo hộ chiếu tín dụng phục vụ thẩm định ngân hàng.
          </p>

          {demoError && (
            <div className="p-4 rounded-2xl text-xs sm:text-sm bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 mb-8 max-w-xl mx-auto flex items-center gap-2.5">
              <ShieldAlert size={16} className="shrink-0 text-amber-600" />
              <span>{demoError}</span>
            </div>
          )}

          {/* Nested Button-in-Button Capsule CTAs */}
          <div className="landing-hero-actions flex flex-wrap items-center justify-center gap-4 mb-16 sm:mb-20">
            <a
              href="#demo-portals"
              className="group inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] shadow-md hover:shadow-lg no-underline cursor-pointer"
            >
              <UserCheck size={18} className="text-emerald-200" />
              <span>Kiểm tra cổng phân vai</span>
              <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight size={14} />
              </span>
            </a>

            <a
              href="#interactive-preview"
              className="group inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm sm:text-base rounded-full border border-slate-300 dark:border-slate-700 transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] shadow-xs no-underline cursor-pointer"
            >
              <Activity size={18} className="text-emerald-600 dark:text-emerald-400" />
              <span>Thử bộ giả lập hộ chiếu tín dụng</span>
              <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                <ArrowRight size={14} className="text-slate-600 dark:text-slate-400" />
              </span>
            </a>
          </div>

          {/* 4 Thẻ Quy Chuẩn Pháp Lý 2026 (Double-Bezel Micro Architecture) */}
          <div id="compliance" className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 max-w-4xl mx-auto">
            {/* Spec Card 1 */}
            <div className="gsap-stat-card rounded-3xl p-1.5 bg-slate-200/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-4 sm:p-5 text-left h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <span className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Bỏ Thuế Khoán
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 dark:text-slate-100 my-0.5">
                  01/01/2026
                </div>
                <div className="text-[0.6875rem] text-emerald-700 dark:text-emerald-400 font-semibold font-mono mt-1">
                  {LEGAL_REFS.SHORT.RES_198_SHORT}
                </div>
              </div>
            </div>

            {/* Spec Card 2 */}
            <div className="gsap-stat-card rounded-3xl p-1.5 bg-slate-200/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-4 sm:p-5 text-left h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <span className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Sổ Kế Toán HKD
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 dark:text-slate-100 my-0.5">
                  {LEGAL_REFS.FORM_S1A_SHORT}
                </div>
                <div className="text-[0.6875rem] text-emerald-700 dark:text-emerald-400 font-semibold font-mono mt-1">
                  {LEGAL_REFS.SHORT.CIRCULAR_152_SHORT}
                </div>
              </div>
            </div>

            {/* Spec Card 3 */}
            <div className="gsap-stat-card rounded-3xl p-1.5 bg-slate-200/60 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-4 sm:p-5 text-left h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <span className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Ngưỡng Thuế 1 Tỷ
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 dark:text-slate-100 my-0.5">
                  {LEGAL_REFS.SHORT.DECREE_141_SHORT}
                </div>
                <div className="text-[0.6875rem] text-emerald-700 dark:text-emerald-400 font-semibold font-mono mt-1">
                  Giám sát tự động
                </div>
              </div>
            </div>

            {/* Spec Card 4 */}
            <div className="gsap-stat-card rounded-3xl p-1.5 bg-slate-200/60 dark:bg-white/5 border border-slate-200 dark:border-slate-800/80 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-4 sm:p-5 text-left h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <span className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                  Bảo Vệ Dữ Liệu
                </span>
                <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 dark:text-slate-100 my-0.5">
                  {LEGAL_REFS.SHORT.DATA_PROTECTION_DECREE_SHORT}
                </div>
                <div className="text-[0.6875rem] text-emerald-700 dark:text-emerald-400 font-semibold font-mono mt-1">
                  Quyền đồng thuận chia sẻ
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Interactive Live Credit Passport Simulator (Double-Bezel) */}
      <section
        id="interactive-preview"
        aria-label="Mô phỏng sức chịu đựng dòng tiền và chỉ số Basel III"
        className="w-full block bg-slate-100/50 dark:bg-[#0b0f17] py-20 sm:py-28 border-b border-slate-200/80 dark:border-slate-800/80"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-slate-100 mb-3 tracking-tight [text-wrap:balance]">
              Bộ Thử Nghiệm Hộ Chiếu Tín Dụng Trực Tuyến
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed [text-wrap:pretty]">
              Mô phỏng sức chịu đựng dòng tiền (-10%, -20%, -30%) và độ nhạy hệ số DSCR theo chuẩn Basel III.
            </p>
          </div>

          {/* Double-Bezel Simulator Container */}
          <div className="rounded-[2.25rem] p-2 sm:p-2.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-xl">
            <div className="w-full bg-white dark:bg-[#111827] rounded-[calc(2.25rem-0.625rem)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] overflow-hidden">
              {/* Preset Switcher Tabs */}
              <div className="flex border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0d121f] overflow-x-auto p-2 gap-2">
                <button
                  type="button"
                  className={`flex-1 min-w-[200px] flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-2xl transition-[color,background-color,border-color,box-shadow] duration-150 cursor-pointer border ${
                    simPreset === 'normal'
                      ? 'bg-white dark:bg-[#1e293b] text-emerald-800 dark:text-emerald-300 border-slate-300 dark:border-slate-700 shadow-sm'
                      : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                  onClick={() => handlePresetChange('normal')}
                >
                  <CheckCircle2 size={16} className={simPreset === 'normal' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
                  <span>1. Vận hành chuẩn (Cấp 1+2)</span>
                </button>
                <button
                  type="button"
                  className={`flex-1 min-w-[200px] flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-2xl transition-[color,background-color,border-color,box-shadow] duration-150 cursor-pointer border ${
                    simPreset === 'shock'
                      ? 'bg-white dark:bg-[#1e293b] text-emerald-800 dark:text-emerald-300 border-slate-300 dark:border-slate-700 shadow-sm'
                      : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                  onClick={() => handlePresetChange('shock')}
                >
                  <SlidersHorizontal size={16} className={simPreset === 'shock' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
                  <span>2. Sốc doanh thu (-20%)</span>
                </button>
                <button
                  type="button"
                  className={`flex-1 min-w-[200px] flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold rounded-2xl transition-[color,background-color,border-color,box-shadow] duration-150 cursor-pointer border ${
                    simPreset === 'tier3'
                      ? 'bg-white dark:bg-[#1e293b] text-emerald-800 dark:text-emerald-300 border-slate-300 dark:border-slate-700 shadow-sm'
                      : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                  onClick={() => handlePresetChange('tier3')}
                >
                  <Scale size={16} className={simPreset === 'tier3' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
                  <span>3. Tự tải tệp CSV (Cấp 3)</span>
                </button>
              </div>

              {/* Simulator Main Body */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6 sm:p-8">
                <div className="flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                        Hồ sơ thẩm định BelieveLedger
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[0.6875rem] font-mono tabular-nums font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        CODE: ST-2026-LIVE
                      </span>
                    </div>

                    {/* Overall Score Box */}
                    <div className="flex items-center gap-4 p-4 sm:p-5 bg-slate-50 dark:bg-[#0d121f] border border-slate-200/80 dark:border-slate-800 rounded-2xl mb-5">
                      <div className="score-badge-box w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex flex-col items-center justify-center shrink-0 shadow-xs">
                        <span ref={scoreNumRef} className="text-2xl font-bold font-mono tabular-nums leading-none">
                          {sim.score}
                        </span>
                        <span className="text-[0.625rem] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">/100</span>
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 m-0 leading-tight [text-wrap:balance]">
                          {sim.rating}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-1 leading-snug [text-wrap:pretty]">{sim.statusText}</p>
                        <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 mt-2 flex items-center gap-1">
                          <ShieldCheck size={14} /> Nguồn: {sim.trustTier}
                        </div>
                      </div>
                    </div>

                    {/* 4 Chỉ số chi tiết */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 bg-slate-50 dark:bg-[#0d121f] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          Hạn Mức Đề Xuất Tham Khảo
                        </span>
                        <strong className="text-sm font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                          {fmtVND(sim.safeLimit)}
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-50 dark:bg-[#0d121f] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          Khả Năng Trả Nợ/Tháng
                        </span>
                        <strong className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                          {fmtVND(sim.monthlyCapacity)}
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-50 dark:bg-[#0d121f] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          Đệm Thanh Khoản (Tháng)
                        </span>
                        <strong className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                          {sim.cashBuffer}
                        </strong>
                      </div>
                      <div className="p-3.5 bg-slate-50 dark:bg-[#0d121f] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                        <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium block mb-1">
                          Kỷ Luật Tài Chính
                        </span>
                        <strong className="text-sm font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                          {sim.discipline}/100
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5 Trụ Cột Đánh Giá */}
                <div className="flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-4 uppercase tracking-wider">
                      5 Trụ Cột Đánh Giá Tín Dụng
                    </h4>
                    <div className="space-y-4 mb-5">
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                          <span>1. Ổn Định Doanh Thu</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">{sim.stability}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div
                            className="h-full rounded-full bar-stability bg-emerald-600"
                            style={{ width: `${sim.stability}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                          <span>2. Thanh Khoản Dòng Tiền</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">{sim.liquidity}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div
                            className="h-full rounded-full bar-liquidity bg-teal-600"
                            style={{ width: `${sim.liquidity}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                          <span>3. Hiệu Quả Kinh Doanh</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">{sim.efficiency}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div
                            className="h-full rounded-full bar-efficiency bg-amber-600"
                            style={{ width: `${sim.efficiency}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                          <span>4. Kỷ Luật Thuế & Tín Dụng</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">{sim.discipline}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-200 dark:border-slate-700">
                          <div
                            className="h-full rounded-full bar-discipline bg-indigo-600"
                            style={{ width: `${sim.discipline}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl">
                    <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Ngân hàng đối tác nhận được hồ sơ chuẩn hóa kèm mã xác thực chống chỉnh sửa mà không cần yêu cầu sao kê giấy in mộc đỏ.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 3: 3 Cổng Kiểm Thử Quy Trình (Double-Bezel & Role Accents) */}
      <section id="demo-portals" aria-label="Chọn cổng kiểm thử quy trình theo vai trò" className="w-full block bg-white dark:bg-[#0b0f17] py-20 sm:py-28 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14 sm:mb-20">
            <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-mono font-semibold tracking-wider uppercase bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 mb-3 shadow-2xs">
              Phân vai thực tế
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-slate-100 mb-3 tracking-tight [text-wrap:balance]">
              Chọn cổng kiểm thử quy trình
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed [text-wrap:pretty]">
              Mỗi cổng tương ứng với một vai trò thực tế trong hệ sinh thái tài chính mở theo quy chuẩn pháp lý hiện hành.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Card 1: HKD (Double-Bezel - 5 Columns Asymmetric) */}
            <div className="demo-card lg:col-span-5 rounded-[2rem] p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(2rem-0.375rem)] p-6 sm:p-8 h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5 shadow-xs border border-emerald-100 dark:border-emerald-800/80">
                    <Store size={24} />
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 mb-3">
                    {DEMO_ACCOUNTS.hkd.badge}
                  </span>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Cổng Hộ Kinh Doanh</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6 [text-wrap:pretty]">{DEMO_ACCOUNTS.hkd.desc}</p>
                  <ul className="space-y-3 mb-8">
                    {DEMO_ACCOUNTS.hkd.features.map((f, i) => (
                      <li key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2.5">
                        <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  className="group w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] min-h-[44px] cursor-pointer shadow-xs border-none"
                  onClick={() => handleDemoLogin('hkd')}
                  disabled={loggingInRole === 'hkd'}
                >
                  {loggingInRole === 'hkd' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <>
                      <span>Vào Cổng Hộ Kinh Doanh</span>
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight size={13} />
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Card 2: Bank (Double-Bezel - 4 Columns Asymmetric) */}
            <div className="demo-card lg:col-span-4 rounded-[2rem] p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(2rem-0.375rem)] p-6 sm:p-8 h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-5 shadow-xs border border-teal-100 dark:border-teal-800/80">
                    <Landmark size={24} />
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 mb-3">
                    {DEMO_ACCOUNTS.bank.badge}
                  </span>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Cổng Ngân Hàng</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6 [text-wrap:pretty]">{DEMO_ACCOUNTS.bank.desc}</p>
                  <ul className="space-y-3 mb-8">
                    {DEMO_ACCOUNTS.bank.features.map((f, i) => (
                      <li key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2.5">
                        <CheckCircle2 size={15} className="text-teal-600 dark:text-teal-400 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  className="group w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] min-h-[44px] cursor-pointer shadow-xs border-none"
                  onClick={() => handleDemoLogin('bank')}
                  disabled={loggingInRole === 'bank'}
                >
                  {loggingInRole === 'bank' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <>
                      <span>Vào Cổng Ngân Hàng</span>
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight size={13} />
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Card 3: Tax (Double-Bezel - 3 Columns Asymmetric, Slate/Regulatory Theme) */}
            <div className="demo-card lg:col-span-3 rounded-[2rem] p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(2rem-0.375rem)] p-6 sm:p-8 h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center mb-5 shadow-xs border border-slate-200 dark:border-slate-700">
                    <Scale size={24} />
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 mb-3">
                    {DEMO_ACCOUNTS.tax.badge}
                  </span>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Cổng Cơ Quan Thuế</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6 [text-wrap:pretty]">{DEMO_ACCOUNTS.tax.desc}</p>
                  <ul className="space-y-3 mb-8">
                    {DEMO_ACCOUNTS.tax.features.map((f, i) => (
                      <li key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2.5">
                        <CheckCircle2 size={15} className="text-slate-700 dark:text-slate-300 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  className="group w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold text-sm rounded-full transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] min-h-[44px] cursor-pointer shadow-xs border-none"
                  onClick={() => handleDemoLogin('tax')}
                  disabled={loggingInRole === 'tax'}
                >
                  {loggingInRole === 'tax' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <>
                      <span>Vào Cổng Cơ Quan Thuế</span>
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight size={13} />
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 4: Quy Trình 4 Bước Khép Kín (Double-Bezel Micro Specs) ─ */}
      <section id="architecture" aria-label="Quy trình 4 bước chuyển hóa dữ liệu sổ sách" className="w-full block bg-slate-100/50 dark:bg-[#0b0f17] py-20 sm:py-28 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14 sm:mb-20">
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-slate-100 mb-3 tracking-tight [text-wrap:balance]">
              Quy trình 4 bước chuyển hóa dữ liệu sổ sách
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed [text-wrap:pretty]">
              Biến dòng tiền thực tế thành tài sản tín nhiệm có giá trị pháp lý và tính thanh khoản cao.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Step 1 */}
            <div className="workflow-card rounded-3xl p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-6 h-full relative overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div className="text-4xl font-extrabold font-mono text-slate-200 dark:text-slate-800/80 absolute top-3 right-4 select-none pointer-events-none">
                  01
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <Database size={20} />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Thu Thập Đa Nguồn</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed m-0 [text-wrap:pretty]">
                  Nhập sao kê ngân hàng, hóa đơn điện tử XML, dữ liệu máy POS và sàn thương mại điện tử có gắn nhãn nguồn gốc.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="workflow-card rounded-3xl p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-6 h-full relative overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div className="text-4xl font-extrabold font-mono text-slate-200 dark:text-slate-800/80 absolute top-3 right-4 select-none pointer-events-none">
                  02
                </div>
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-4">
                  <Cpu size={20} />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">AI Phân Loại & Đối Soát</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed m-0 [text-wrap:pretty]">
                  Mô hình AI tự động bóc tách doanh thu/chi phí, kết hợp cơ chế người dùng xác nhận giao dịch đặc thù (HITL).
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="workflow-card rounded-3xl p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-6 h-full relative overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div className="text-4xl font-extrabold font-mono text-slate-200 dark:text-slate-800/80 absolute top-3 right-4 select-none pointer-events-none">
                  03
                </div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <FileCheck size={20} />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Lập Sổ S1a & Thuế</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed m-0 [text-wrap:pretty]">
                  Tự động kết xuất Sổ doanh thu chi phí Mẫu S1a-HKD theo TT 152/2025 và giám sát ngưỡng doanh thu 1 tỷ NĐ 141/2026.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="workflow-card rounded-3xl p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(1.5rem-0.375rem)] p-6 h-full relative overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div className="text-4xl font-extrabold font-mono text-slate-200 dark:text-slate-800/80 absolute top-3 right-4 select-none pointer-events-none">
                  04
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                  <ShieldCheck size={20} />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Hộ Chiếu Tín Dụng</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed m-0 [text-wrap:pretty]">
                  Đóng gói hồ sơ 5 nhóm chỉ báo kèm Stress-test, chia sẻ có ủy quyền tới ngân hàng phục vụ thẩm định nhanh chóng & chính xác.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 5: Data Trust Tiers (Double-Bezel Table Architecture) ─ */}
      <section id="trust-tiers" aria-label="Phân tầng dữ liệu và nguồn gốc kiểm chứng" className="w-full block bg-white dark:bg-[#0b0f17] py-20 sm:py-28 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-slate-100 mb-3 tracking-tight [text-wrap:balance]">
              Phân Tầng Dữ Liệu 3 Cấp
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-xs sm:text-sm leading-relaxed [text-wrap:pretty]">
              BelieveLedger ghi nhận nguồn gốc và phân tầng độ tin cậy để hạn chế rủi ro làm giả số liệu và hỗ trợ thẩm định ngân hàng.
            </p>
          </div>

          <div className="rounded-[2rem] p-2 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-lg">
            <div className="w-full overflow-x-auto rounded-[calc(2rem-0.5rem)] bg-white dark:bg-[#111827] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d121f] text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="p-4 sm:p-5 w-28">Phân tầng</th>
                    <th className="p-4 sm:p-5">Nguồn dữ liệu</th>
                    <th className="p-4 sm:p-5">Mức độ tin cậy</th>
                    <th className="p-4 sm:p-5">Mục đích sử dụng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition-colors">
                    <td className="p-4 sm:p-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono tabular-nums">
                        Cấp 1
                      </span>
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-slate-900 dark:text-slate-100">API mở của ngân hàng</strong> (có ủy quyền)
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-emerald-600 dark:text-emerald-400 font-mono tabular-nums font-bold">Đủ chuẩn thẩm định ngân hàng (Rất cao)</strong>
                    </td>
                    <td className="p-4 sm:p-5 text-slate-600 dark:text-slate-400">
                      Nguồn trực tiếp từ ngân hàng; đủ điều kiện tiếp nhận thẩm định tín dụng.
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition-colors">
                    <td className="p-4 sm:p-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono tabular-nums">
                        Cấp 2
                      </span>
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-slate-900 dark:text-slate-100">Hóa Đơn Điện Tử XML / POS / Sàn TMĐT</strong>
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-indigo-600 dark:text-indigo-400 font-mono tabular-nums font-bold">Cao (85%)</strong>
                    </td>
                    <td className="p-4 sm:p-5 text-slate-600 dark:text-slate-400">
                      Kiểm tra cấu trúc & đối soát chéo giao dịch nghiệp vụ bán hàng.
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition-colors">
                    <td className="p-4 sm:p-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-mono tabular-nums">
                        Cấp 3
                      </span>
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-slate-900 dark:text-slate-100">Tệp CSV / XLSX do người dùng tự tải lên</strong>
                    </td>
                    <td className="p-4 sm:p-5">
                      <strong className="text-amber-600 dark:text-amber-400 font-mono tabular-nums font-bold">Tham khảo (60%)</strong>
                    </td>
                    <td className="p-4 sm:p-5 text-slate-600 dark:text-slate-400">
                      Phù hợp quản trị dòng tiền nội bộ; không dùng riêng lẻ cho hồ sơ phê duyệt tín dụng.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 6: Ma Trận Đối Chiếu Điểm Đau & Lời Giải Công Nghệ (Problem-Solution Impact Matrix) ─── */}
      <section id="impact-matrix" aria-label="Mô hình giải quyết thách thức thực tiễn cho Hộ kinh doanh và Ngân hàng" className="w-full block bg-slate-100/50 dark:bg-[#0b0f17] py-20 sm:py-28">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-slate-900 dark:text-slate-100 mb-3 tracking-tight [text-wrap:balance]">
              Mô hình giải quyết thách thức thực tiễn
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-xs sm:text-sm leading-relaxed [text-wrap:pretty]">
              Giải quyết đồng thời gánh nặng tuân thủ thuế của hơn 6 triệu Hộ Kinh Doanh và bài toán chi phí thẩm định rủi ro của Hệ thống Tổ Chức Tín Dụng.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Perspective 1: Hộ Kinh Doanh */}
            <div className="testimonial-card rounded-[2rem] p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(2rem-0.375rem)] p-6 sm:p-8 h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
                        <Store size={20} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">Góc Nhìn Hộ Kinh Doanh</h3>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">6,036 triệu HKD • 30% GDP</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      Bên Vay & Người Kê Khai
                    </span>
                  </div>

                  {/* Điểm đau thực trạng */}
                  <div className="mb-4 p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40">
                    <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <ShieldAlert size={13} />
                      <span>Rào cản tiếp cận tín dụng thực tế</span>
                    </div>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li>Khoảng 70% không tiếp cận được tín dụng ngân hàng do thiếu báo cáo tài chính kiểm toán và tài sản thế chấp (Ngân hàng Thế giới).</li>
                      <li>Áp lực bãi bỏ thuế khoán ({LEGAL_REFS.SHORT.RES_198_SHORT}) và ghi Sổ {LEGAL_REFS.FORM_S1A_SHORT} ({LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}) gây quá tải sổ sách thủ công.</li>
                      <li>Lo ngại lộ bí mật dòng tiền kinh doanh khi phải nộp bản in sao kê giấy thô cho bên thứ ba.</li>
                    </ul>
                  </div>

                  {/* Lời giải BelieveLedger */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/40">
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      <span>Giá trị từ BelieveLedger</span>
                    </div>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li>Tự động bóc tách doanh thu/chi phí và kết xuất Sổ {LEGAL_REFS.FORM_S1A_SHORT} đạt chuẩn pháp lý, tiết kiệm thời gian và chi phí ghi chép sổ sách thủ công.</li>
                      <li>Tạo hộ chiếu tín dụng trung lập, minh bạch điểm số và kiểm soát quyền riêng tư ({LEGAL_REFS.DATA_PROTECTION}).</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Mục tiêu: Phổ cập tài chính & Tuân thủ tự động</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">Tần suất: Hàng ngày/Quý</span>
                </div>
              </div>
            </div>

            {/* Perspective 2: Tổ Chức Tín Dụng & Ngân Hàng */}
            <div className="testimonial-card rounded-[2rem] p-1.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10 transition-transform duration-200 hover:-translate-y-1">
              <div className="bg-white dark:bg-[#111827] rounded-[calc(2rem-0.375rem)] p-6 sm:p-8 h-full flex flex-col justify-between shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200 dark:border-teal-800">
                        <Landmark size={20} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">Góc Nhìn Tổ Chức Tín Dụng</h3>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Khoảng trống 24 tỷ USD tín dụng</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                      Bên Thẩm Định & Giải Ngân
                    </span>
                  </div>

                  {/* Điểm đau thực trạng */}
                  <div className="mb-4 p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40">
                    <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <ShieldAlert size={13} />
                      <span>Thách thức thẩm định tín dụng nhỏ lẻ</span>
                    </div>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li>Chi phí thẩm định thực địa quá lớn so với quy mô các món vay nhỏ lẻ của hộ kinh doanh.</li>
                      <li>Rủi ro số liệu bị làm giả hoặc xào nấu khi chỉ dựa vào dữ liệu tự kê khai không có nguồn gốc kiểm chứng.</li>
                      <li>Thiếu công cụ chuẩn hóa để kiểm tra độ chịu đựng của khách hàng trước các cú sốc doanh thu bất ngờ.</li>
                    </ul>
                  </div>

                  {/* Lời giải BelieveLedger */}
                  <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/40">
                    <div className="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 size={13} />
                      <span>Giá trị từ BelieveLedger</span>
                    </div>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li>Chuẩn hóa 5 nhóm chỉ báo tài chính, kết hợp mã lý do giải trình và phân tầng nguồn gốc dữ liệu theo 3 cấp.</li>
                      <li>Bộ kiểm tra sức chịu đựng theo 3 kịch bản (-10%, -20%, -30%) giúp rút ngắn thời gian thẩm định sơ bộ theo {LEGAL_REFS.SHORT.LAW_32_SHORT}.</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Mục tiêu: Kiểm soát chi phí rủi ro và mở rộng khách hàng đạt chuẩn</span>
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">Tuân thủ: {LEGAL_REFS.SHORT.LAW_32_SHORT}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Academic / Sandbox Disclaimer Banner */}
          <div className="mt-8 p-4 rounded-2xl bg-slate-200/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 text-center text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl mx-auto">
            <strong className="text-slate-800 dark:text-slate-200 font-semibold">Tuyên bố tính trung lập học thuật và pháp lý:</strong> BelieveLedger là giải pháp phần mềm hạ tầng dữ liệu và chấm điểm tín dụng phân tầng. Nền tảng hoạt động trung lập, tuân thủ {LEGAL_REFS.OPEN_API_TECHNICAL} và {LEGAL_REFS.SANDBOX_DECREE}, không trực tiếp huy động vốn hay cấp tín dụng.
          </div>
        </div>
      </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <ProjectFooter dark />
    </div>
  );
}
