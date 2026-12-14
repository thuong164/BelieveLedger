import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  User,
  Store,
  FileText,
  Briefcase,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Award,
  CheckCircle2,
  Moon,
  Sun,
  FileSpreadsheet,
  Zap,
  Check,
  Scale,
} from 'lucide-react';
import gsap from 'gsap';
import ProjectFooter from '../../components/layout/ProjectFooter';
import { useGSAP } from '@gsap/react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { homeForRole } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';
import {
  TAX_INDUSTRY_GROUPS,
  TAX_INDUSTRY_GROUP_LIST,
  TAX_CODE_REGEX,
} from '../../constants/labels';

export default function RegisterPage() {
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    business_name: '',
    tax_code: '',
    industry_group: 'distribution',
    industry: TAX_INDUSTRY_GROUPS.distribution.shortName,
    region: 'TP. Hồ Chí Minh',
    revenue_scale: 'under_1b',
    agree_terms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(false);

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
              { opacity: 1, y: 0, duration: 0.35, stagger: 0.04 },
              '-=0.3'
            );
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'industry_group') {
      const selectedMeta = TAX_INDUSTRY_GROUPS[value];
      setForm((prev) => ({
        ...prev,
        industry_group: value,
        industry: selectedMeta ? selectedMeta.shortName : value,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.checked }));
  };

  // Tính toán sức mạnh mật khẩu và kiểm tra chuẩn OWASP (chữ cái + chữ số)
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, text: 'Chưa nhập mật khẩu', color: 'text-slate-400', barColor: 'bg-slate-200 dark:bg-slate-700', hasOwaspValid: false };
    
    const hasMinLen = pass.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(pass);
    const hasNum = /\d/.test(pass);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pass);
    
    const hasOwaspValid = hasMinLen && hasLetter && hasNum;
    const score = (hasMinLen ? 1 : 0) + (hasNum ? 1 : 0) + (hasLetter ? 1 : 0) + (hasSpecial ? 1 : 0);

    if (!hasOwaspValid) {
      if (!hasMinLen) return { score: 1, text: 'Tối thiểu 8 ký tự', color: 'text-red-500', barColor: 'bg-red-500', hasOwaspValid: false };
      return { score: 2, text: 'Cần có cả chữ cái và số', color: 'text-amber-500', barColor: 'bg-amber-500', hasOwaspValid: false };
    }

    if (score <= 2) return { score: 2, text: 'Trung bình (Đủ điều kiện)', color: 'text-amber-500', barColor: 'bg-amber-500', hasOwaspValid: true };
    if (score === 3) return { score: 3, text: 'Khá tốt', color: 'text-blue-500', barColor: 'bg-blue-500', hasOwaspValid: true };
    return { score: 4, text: 'Mạnh & Chuẩn an toàn', color: 'text-emerald-700 dark:text-emerald-400', barColor: 'bg-emerald-600', hasOwaspValid: true };
  };

  const strength = getPasswordStrength(form.password);
  const isPasswordMatch = form.confirmPassword ? form.password === form.confirmPassword : true;
  const isTaxCodeValid = form.tax_code ? TAX_CODE_REGEX.test(form.tax_code.trim()) : true;
  const selectedIndustryMeta = TAX_INDUSTRY_GROUPS[form.industry_group] || TAX_INDUSTRY_GROUPS.distribution;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || activeRequestRef.current) return;
    setError('');

    // Validation 1: Mật khẩu so khớp
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp với mật khẩu đã nhập.');
      return;
    }

    // Validation 2: Chuẩn OWASP chữ cái + số
    if (!strength.hasOwaspValid) {
      setError('Mật khẩu phải dài tối thiểu 8 ký tự và bao gồm ít nhất một chữ cái và một chữ số.');
      return;
    }

    // Validation 3: Mã số thuế
    const trimmedTaxCode = form.tax_code.trim();
    if (!TAX_CODE_REGEX.test(trimmedTaxCode)) {
      setError('Mã số thuế không hợp lệ. Vui lòng nhập 10 chữ số (hoặc 13 chữ số định dạng xxxxxxxxxx-xxx).');
      return;
    }

    // Validation 4: Điều khoản
    if (!form.agree_terms) {
      setError('Vui lòng đọc và tích chọn đồng ý với Điều khoản dịch vụ và Cam kết bảo vệ dữ liệu cá nhân.');
      return;
    }

    activeRequestRef.current = true;
    setLoading(true);
    try {
      const res = await register({
        email: form.email.trim(),
        password: form.password,
        full_name: form.full_name.trim(),
        business_name: form.business_name.trim(),
        tax_code: trimmedTaxCode,
        industry: form.industry,
        industry_group: form.industry_group,
        region: form.region,
        role: 'hkd',
      });
      navigate(homeForRole(res.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
      activeRequestRef.current = false;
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
            to="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-xs transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] no-underline"
          >
            Đăng nhập
            <ArrowRight size={13} />
          </Link>
        </div>
      </header>

      {/* Main Registration Split Container */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 my-auto z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          
          {/* Left Column: FinTech Identity & Legal Compliance Showcase */}
          <div className="auth-reveal-left hidden lg:flex lg:col-span-5 flex-col justify-between p-8 rounded-[2rem] bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-100/80 dark:from-[#06241b] dark:via-[#091e1d] dark:to-[#041611] text-slate-900 dark:text-white border border-emerald-200/80 dark:border-emerald-500/30 shadow-lg dark:shadow-2xl relative overflow-hidden">
            {/* Background Decorative Rings */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute -right-20 -bottom-20 w-64 h-64 rounded-full border border-emerald-500/10 dark:border-emerald-500/15" />
              <div className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full border border-teal-500/15 dark:border-teal-500/20" />
            </div>

            <div className="relative z-10 space-y-5">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-400/10 border border-emerald-300/80 dark:border-emerald-400/30 text-emerald-800 dark:text-emerald-300 text-[0.6875rem] font-bold uppercase tracking-widest">
                <FileSpreadsheet size={13} className="text-emerald-600 dark:text-emerald-400" />
                Lộ Trình Bãi Bỏ Thuế Khoán ({LEGAL_REFS.SHORT.RES_198_SHORT})
              </div>

              {/* 2-Line Hero Iron Rule */}
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight leading-tight text-slate-900 dark:!text-white m-0 [text-wrap:balance]">
                  Minh bạch Dòng tiền. <br />
                  <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
                    Vững vàng Pháp lý.
                  </span>
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 [text-wrap:pretty]">
                  Đăng ký tài khoản Hộ kinh doanh để khởi tạo Hộ Chiếu Tín Dụng chuẩn ngân hàng và lập Sổ Kế Toán Số (S1a / S2a) theo {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR} & {LEGAL_REFS.SHORT.RES_198_SHORT}.
                </p>
              </div>

              {/* 4 Value Pillars */}
              <div className="space-y-2.5 pt-1">
                <div className="p-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border border-emerald-200 dark:border-emerald-400/30 shrink-0">
                    <Award size={18} />
                  </div>
                  <div>
                    <span className="text-xs font-bold block text-slate-900 dark:text-white">Khởi tạo Hộ Chiếu Tín Dụng</span>
                    <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Chấm điểm FHS tự động từ sao kê & hóa đơn</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center border border-teal-200 dark:border-teal-400/30 shrink-0">
                    <FileText size={18} />
                  </div>
                  <div>
                    <span className="text-xs font-bold block text-slate-900 dark:text-white">Sổ Kế Toán S1a hoặc S2a</span>
                    <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Phân định theo ngưỡng <span className="font-mono tabular-nums">1</span> tỷ đồng/năm</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center border border-indigo-200 dark:border-indigo-800 shrink-0">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <span className="text-xs font-bold block text-slate-900 dark:text-white">Ủy Quyền Chia Sẻ Dữ Liệu</span>
                    <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Kiểm soát truy cập chuẩn {LEGAL_REFS.SHORT.DATA_PROTECTION_DECREE_SHORT}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-emerald-200/60 dark:border-white/15 shadow-xs backdrop-blur-md flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border border-emerald-200 dark:border-emerald-400/30 shrink-0">
                    <Zap size={18} />
                  </div>
                  <div>
                    <span className="text-xs font-bold block text-slate-900 dark:text-white">Bảo Chứng Toàn Vẹn SHA-256</span>
                    <span className="text-[0.6875rem] text-slate-500 dark:text-slate-300">Dữ liệu nguồn cấp 1-2 theo chuẩn ngân hàng mở</span>
                  </div>
                </div>
              </div>

              {/* 4 Tax Group Rates Live Tag Strip */}
              <div className="p-3 rounded-xl bg-emerald-100/60 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/20 space-y-1 text-[0.6875rem] text-emerald-900 dark:text-emerald-200">
                <div className="font-bold flex items-center gap-1.5">
                  <Scale size={13} />
                  <span>4 Nhóm ngành thuế theo {LEGAL_REFS.SHORT.CIRCULAR_40_SHORT}:</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[0.625rem]">
                  <span>• Phân phối hàng: <strong className="font-mono tabular-nums">1.5%</strong></span>
                  <span>• Dịch vụ, lưu trú: <strong className="font-mono tabular-nums">7.0%</strong></span>
                  <span>• Sản xuất, F&B: <strong className="font-mono tabular-nums">4.5%</strong></span>
                  <span>• Kinh doanh khác: <strong className="font-mono tabular-nums">3.0%</strong></span>
                </div>
              </div>
            </div>

            {/* Bottom Trust Pillars */}
            <div className="relative z-10 pt-4 border-t border-slate-200 dark:border-white/15 flex items-center justify-between text-[0.6875rem] text-slate-500 dark:text-slate-300">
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
              <div className="p-6 sm:p-8 rounded-[calc(2rem-0.625rem)] bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 shadow-xs space-y-4">
                
                {/* Header */}
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[0.6875rem] font-bold tracking-wide uppercase">
                    Đăng Ký Tài Khoản Hộ Kinh Doanh
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-slate-100 tracking-tight m-0 [text-wrap:balance]">
                    Khởi tạo hồ sơ số
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0 [text-wrap:pretty]">
                    Điền thông tin cơ sở kinh doanh để bắt đầu đối soát dòng tiền và chuẩn hóa hồ sơ tín dụng.
                  </p>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="p-3 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 flex items-start gap-2.5 animate-shake">
                    <span className="font-bold shrink-0">Lỗi:</span>
                    <span>{error}</span>
                  </div>
                )}

                {/* Registration Form */}
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  
                  {/* Section 1 Header */}
                  <div className="auth-stagger-item flex items-center gap-2 pb-1 border-b border-slate-200 dark:border-slate-800">
                    <User size={14} className="text-emerald-700 dark:text-emerald-400" />
                    <span className="text-[0.6875rem] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      1. Thông tin chủ hộ & Tài khoản đăng nhập
                    </span>
                  </div>

                  <div className="auth-stagger-item grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-name" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Họ và tên chủ hộ kinh doanh
                      </label>
                      <div className="relative flex items-center">
                        <User size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-name"
                          name="full_name"
                          autoComplete="name"
                          placeholder="Nguyễn Văn A"
                          value={form.full_name}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="reg-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Email đăng nhập
                      </label>
                      <div className="relative flex items-center">
                        <Mail size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="chuho@hokd.vn"
                          value={form.email}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Mật khẩu & Xác nhận mật khẩu (2 cột) */}
                  <div className="auth-stagger-item grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label htmlFor="reg-pass" className="block text-xs font-bold text-slate-700 dark:text-slate-300 m-0">
                          Mật khẩu
                        </label>
                        {form.password && (
                          <span className={`text-[0.625rem] font-bold ${strength.color}`}>
                            {strength.text}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <Lock size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-pass"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Tối thiểu 8 ký tự, có chữ & số"
                          value={form.password}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-9 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer border-none bg-transparent rounded-lg"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label htmlFor="reg-confirm-pass" className="block text-xs font-bold text-slate-700 dark:text-slate-300 m-0">
                          Xác nhận mật khẩu
                        </label>
                        {form.confirmPassword && (
                          <span className={`text-[0.625rem] font-bold ${isPasswordMatch ? 'text-emerald-600' : 'text-red-500'}`}>
                            {isPasswordMatch ? 'Khớp mật khẩu' : 'Không khớp'}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <Lock size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-confirm-pass"
                          name="confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Nhập lại mật khẩu"
                          value={form.confirmPassword}
                          onChange={handleChange}
                          className={`w-full min-h-[42px] pl-9 pr-9 py-1.5 bg-slate-50/70 dark:bg-slate-900 border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-3 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium ${
                            form.confirmPassword && !isPasswordMatch
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:ring-emerald-600/15'
                          }`}
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer border-none bg-transparent rounded-lg"
                          onClick={() => setShowConfirmPassword((p) => !p)}
                          aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Section 2 Header */}
                  <div className="auth-stagger-item flex items-center gap-2 pb-1 pt-1.5 border-b border-slate-200 dark:border-slate-800">
                    <Store size={14} className="text-emerald-700 dark:text-emerald-400" />
                    <span className="text-[0.6875rem] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      2. Thông tin cơ sở kinh doanh & Kế toán thuế
                    </span>
                  </div>

                  <div className="auth-stagger-item grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-biz" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Tên Hộ kinh doanh (theo GPKD)
                      </label>
                      <div className="relative flex items-center">
                        <Store size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-biz"
                          name="business_name"
                          placeholder="Hộ KD Cà Phê Xanh"
                          value={form.business_name}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label htmlFor="reg-tax" className="block text-xs font-bold text-slate-700 dark:text-slate-300 m-0">
                          Mã số thuế HKD
                        </label>
                        {form.tax_code && (
                          <span className={`text-[0.625rem] font-bold ${isTaxCodeValid ? 'text-emerald-600' : 'text-red-500'}`}>
                            {isTaxCodeValid ? 'MST hợp lệ' : 'Cần 10 hoặc 13 số'}
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <FileText size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                          id="reg-tax"
                          name="tax_code"
                          placeholder="0312345678 hoặc 0312345678-001"
                          value={form.tax_code}
                          onChange={handleChange}
                          className={`w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-3 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium font-mono tabular-nums ${
                            form.tax_code && !isTaxCodeValid
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:ring-emerald-600/15'
                          }`}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Chọn Quy mô Doanh thu Dự kiến (Ngưỡng 1 tỷ đồng) */}
                  <div className="auth-stagger-item space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Quy mô doanh thu dự kiến / năm ({LEGAL_REFS.TAX_THRESHOLD_1B})
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, revenue_scale: 'under_1b' }))}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-[color,background-color,border-color,box-shadow] duration-150 flex items-start gap-2.5 ${
                          form.revenue_scale === 'under_1b'
                            ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-slate-50/70 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          form.revenue_scale === 'under_1b' ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          {form.revenue_scale === 'under_1b' && <Check size={10} strokeWidth={3} />}
                        </div>
                        <div>
                          <span className="text-xs font-bold block text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                            ≤ 1 tỷ đồng/năm (Sổ S1a-HKD)
                          </span>
                          <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 leading-tight block">
                            Doanh thu thuộc diện miễn thuế GTGT & TNCN theo luật
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, revenue_scale: 'over_1b' }))}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-[color,background-color,border-color,box-shadow] duration-150 flex items-start gap-2.5 ${
                          form.revenue_scale === 'over_1b'
                            ? 'bg-amber-50 dark:bg-amber-950/70 border-amber-500 ring-2 ring-amber-500/20'
                            : 'bg-slate-50/70 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          form.revenue_scale === 'over_1b' ? 'border-amber-600 bg-amber-600 text-white' : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          {form.revenue_scale === 'over_1b' && <Check size={10} strokeWidth={3} />}
                        </div>
                        <div>
                          <span className="text-xs font-bold block text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                            &gt; 1 tỷ đồng/năm (Sổ S2a-HKD)
                          </span>
                          <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 leading-tight block">
                            Kê khai tính thuế theo tỷ lệ % doanh thu từng nhóm ngành
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 4 Nhóm ngành thuế theo TT 40/2021 & Tỉnh thành */}
                  <div className="auth-stagger-item grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-ind-grp" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Nhóm ngành tính thuế ({LEGAL_REFS.SHORT.CIRCULAR_40_SHORT})
                      </label>
                      <div className="relative flex items-center">
                        <Briefcase size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <select
                          id="reg-ind-grp"
                          name="industry_group"
                          value={form.industry_group}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium cursor-pointer"
                        >
                          {TAX_INDUSTRY_GROUP_LIST.map((grp) => (
                            <option key={grp.key} value={grp.key}>
                              {grp.shortName} (Thuế {grp.totalRateDisplay})
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className="text-[0.625rem] text-emerald-700 dark:text-emerald-400 block truncate font-mono tabular-nums">
                        Thuế suất: {selectedIndustryMeta.totalRateDisplay} ({selectedIndustryMeta.vatRateDisplay} GTGT + {selectedIndustryMeta.pitRateDisplay} TNCN)
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="reg-reg" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Tỉnh / Thành phố
                      </label>
                      <div className="relative flex items-center">
                        <MapPin size={15} className="absolute left-3 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <select
                          id="reg-reg"
                          name="region"
                          value={form.region}
                          onChange={handleChange}
                          className="w-full min-h-[42px] pl-9 pr-3 py-1.5 bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 transition-[border-color,box-shadow,background-color] duration-150 font-medium cursor-pointer"
                        >
                          <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                          <option value="Hà Nội">Hà Nội</option>
                          <option value="Đà Nẵng">Đà Nẵng</option>
                          <option value="Đắk Lắk">Đắk Lắk</option>
                          <option value="Cần Thơ">Cần Thơ</option>
                          <option value="Hải Phòng">Hải Phòng</option>
                          <option value="Khác">Tỉnh thành khác</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Cam kết Bảo vệ Dữ liệu Cá nhân & Điều khoản */}
                  <div className="auth-stagger-item pt-1">
                    <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        name="agree_terms"
                        checked={form.agree_terms}
                        onChange={handleCheckboxChange}
                        className="mt-0.5 w-4 h-4 rounded-sm border-slate-300 dark:border-slate-700 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer shrink-0"
                        required
                      />
                      <span className="text-[0.6875rem] text-slate-600 dark:text-slate-300 leading-snug">
                        Tôi cam kết thông tin khai báo là trung thực và đồng ý để BelieveLedger lưu trữ, xử lý dữ liệu phục vụ lập sổ sách kế toán thuế ({LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}) và kết nối tín dụng ngân hàng theo {LEGAL_REFS.DATA_PROTECTION_DECREE}.
                      </span>
                    </label>
                  </div>

                  {/* Primary CTA */}
                  <div className="auth-stagger-item pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="group w-full min-h-[48px] inline-flex items-center justify-between px-5 py-2.5 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-900/15 transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer border-none disabled:opacity-60"
                    >
                      <span className="flex items-center gap-2">
                        {loading && <RefreshCw size={16} className="animate-spin" />}
                        {loading ? 'Đang khởi tạo tài khoản…' : 'Đăng ký & Khởi tạo Hộ Chiếu Tín Dụng'}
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
                    Đã có tài khoản BelieveLedger?{' '}
                    <Link
                      to="/login"
                      className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-bold no-underline inline-flex items-center gap-1 ml-1"
                    >
                      Đăng nhập ngay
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
