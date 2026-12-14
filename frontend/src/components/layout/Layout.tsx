import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Upload, ArrowLeftRight, TrendingUp, Heart, Shield, FileText, Share2,
  Building2, Landmark, Settings, LogOut, AlertTriangle, BarChart3, ClipboardList,
  MessageSquare, Menu, X, Sun, Moon, Monitor, PanelLeftClose, PanelLeftOpen, GripVertical, BookOpen, FileOutput, CreditCard,
  FileSpreadsheet, ShieldCheck, Search,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useAuth } from '../../hooks/useAuth';
import { useBankOrg } from '../../hooks/useBankOrg';
import { useTheme } from '../../hooks/useTheme';
import type { Theme } from '../../contexts/ThemeContext';
import { ROLE_LABELS, PORTAL_METAS } from '../../constants/labels';
import { homeForRole } from '../../utils/format';
import ProjectFooter from './ProjectFooter';
import { PrivacyShieldToggle } from './DualModeToggle';
import BottomNavigationBar from './BottomNavigationBar';
import { BankCommandPalette } from '../fintech/BankCommandPalette';
import ConfirmationModal from '../ui/ConfirmationModal';

gsap.registerPlugin(useGSAP);

const WIDTH_KEY = 'believeledger-sidebar-width';
const COLLAPSED_KEY = 'believeledger-sidebar-collapsed';
const DEFAULT_WIDTH = 288;
const MIN_WIDTH = 256;
const COLLAPSED_WIDTH = 76;

function maxWidth() {
  return typeof window === 'undefined' ? 440 : Math.max(320, Math.min(440, Math.round(window.innerWidth * 0.42)));
}

function clampWidth(value: number) {
  return Math.min(maxWidth(), Math.max(MIN_WIDTH, value));
}

function storedWidth() {
  if (typeof window === 'undefined') return DEFAULT_WIDTH;
  const value = Number.parseInt(localStorage.getItem(WIDTH_KEY) || '', 10);
  return Number.isFinite(value) ? clampWidth(value) : DEFAULT_WIDTH;
}

function storedCollapsed() {
  return typeof window !== 'undefined' && localStorage.getItem(COLLAPSED_KEY) === 'true';
}

interface NavItem { to: string; label: string; icon: LucideIcon }
interface NavGroup { title: string; links: NavItem[] }

const hkdNavGroups: NavGroup[] = [
  { title: 'Bàn làm việc', links: [
    { to: '/dashboard', label: 'Bàn làm việc HKD', icon: LayoutDashboard },
    { to: '/inbox', label: 'Hộp thư thông báo', icon: MessageSquare },
  ] },
  { title: 'Sổ sách & Thuế', links: [
    { to: '/books', label: 'Sổ sách & Giám sát thuế', icon: BookOpen },
    { to: '/s1a', label: 'Sổ Doanh thu S1a', icon: FileSpreadsheet },
    { to: '/s2a', label: 'Sổ Thuế S2a', icon: ShieldCheck },
    { to: '/transactions', label: 'Lịch sử giao dịch', icon: ArrowLeftRight },
    { to: '/upload', label: 'Kết nối dữ liệu chứng từ', icon: Upload },
  ] },
  { title: 'Tài chính & Tín dụng', links: [
    { to: '/passport', label: 'Hộ chiếu tín dụng HKD', icon: FileText },
    { to: '/forecast', label: 'Dự báo dòng tiền 30 ngày', icon: TrendingUp },
    { to: '/health', label: 'Sức khỏe tài chính', icon: Heart },
    { to: '/trust', label: 'Độ tin cậy dữ liệu', icon: Shield },
    { to: '/consent', label: 'Chia sẻ dữ liệu tín dụng', icon: Share2 },
  ] },
];

const bankNavGroups: NavGroup[] = [
  { title: 'Bàn làm việc', links: [
    { to: '/bank', label: 'Bàn làm việc Tín dụng', icon: LayoutDashboard },
    { to: '/bank/profiles', label: 'Danh bạ hồ sơ HKD', icon: Building2 },
  ]},
  { title: 'Thẩm định & Quản trị', links: [
    { to: '/bank/risk', label: 'Kiểm soát rủi ro danh mục', icon: AlertTriangle },
    { to: '/bank/requests', label: 'Hàng đợi yêu cầu bổ sung', icon: MessageSquare },
    { to: '/bank/handle', label: 'Trích xuất & Xử lý hồ sơ', icon: FileOutput },
    { to: '/bank/pricing', label: 'Biểu phí & Gói giải pháp', icon: CreditCard },
  ]},
];

const taxNavGroups: NavGroup[] = [
  { title: 'Giám sát nghiệp vụ', links: [
    { to: '/tax', label: 'Bàn làm việc Giám sát Thuế', icon: LayoutDashboard },
    { to: '/tax/reports', label: 'Sổ kế toán & Báo cáo S1a/S2a', icon: ClipboardList },
    { to: '/tax/compliance', label: 'Giám sát tuân thủ thuế', icon: Shield },
  ]},
  { title: 'Phân tích vĩ mô', links: [
    { to: '/tax/stats', label: 'Thống kê ngành & địa bàn', icon: BarChart3 },
    { to: '/tax/anonymous', label: 'Hồ sơ ẩn danh K-Anonymity', icon: Landmark },
  ]},
];

const adminNavGroups: NavGroup[] = [
  { title: 'Quản trị hệ thống', links: [{ to: '/admin', label: 'Bàn làm việc Quản trị', icon: Settings }] },
];

function NavGroupsList({ groups, collapsed, onItemClick }: {
  groups: NavGroup[]; collapsed: boolean; onItemClick?: () => void; isTax?: boolean;
}) {
  return (
    <div className={collapsed ? 'space-y-2' : 'space-y-4'}>
      {groups.map(group => (
        <div key={group.title} className="space-y-1">
          {collapsed
            ? <div className="mx-2 my-2 border-t border-border" aria-hidden="true" />
            : <div className="sidebar-copy whitespace-nowrap overflow-hidden px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-wider text-muted">{group.title}</div>}
          {group.links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/tax' || to === '/bank' || to === '/books'}
              onClick={onItemClick}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) => `group/nav relative flex min-h-[42px] items-center rounded-lg text-xs sm:text-sm font-medium no-underline transition-colors ${
                collapsed ? 'justify-center px-2' : 'gap-3 px-3 py-2'
              } ${isActive
                ? 'bg-portal-light text-portal-text border-portal-border-strong font-semibold shadow-xs'
                : 'text-ink-secondary hover:text-portal-text hover:bg-portal-light/50'
              } ${isActive && !collapsed ? 'border-l-[3px] border-portal-border-strong' : ''}`}
            >
              <Icon size={18} strokeWidth={2} className="shrink-0" />
              {!collapsed && <span className="sidebar-copy min-w-0 whitespace-normal break-words leading-snug">{label}</span>}
              {collapsed && (
                <span role="tooltip" className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[70] -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-lg border border-border bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-xl transition-[transform,opacity] duration-150 group-hover/nav:translate-x-0 group-hover/nav:opacity-100 group-focus-visible/nav:translate-x-0 group-focus-visible/nav:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </div>
  );
}

function BankOrgBadge() {
  const { activeOrg, loading } = useBankOrg();
  if (loading) return null;
  if (!activeOrg) return null;
  return (
    <div className="px-2.5 py-2 rounded-lg bg-portal-light border border-portal-border-strong">
      <span className="block text-[0.625rem] font-bold uppercase tracking-wide text-portal-text font-semibold">Ngân hàng</span>
      <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{activeOrg.name}</span>
    </div>
  );
}

const THEME_OPTIONS: Array<{ value: Theme; label: string; icon: LucideIcon }> = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Tự động', icon: Monitor },
];

function ThemePicker({ collapsed }: { collapsed: boolean }) {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = THEME_OPTIONS.find(option => option.value === theme) || THEME_OPTIONS[2];
  const ActiveIcon = selected.icon;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useGSAP(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(menuRef.current, {
      autoAlpha: open ? 1 : 0,
      y: open ? 0 : 6,
      scale: open ? 1 : 0.98,
      pointerEvents: open ? 'auto' : 'none',
      duration: reduceMotion ? 0 : 0.18,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }, { dependencies: [open], scope: rootRef });

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        className={`inline-flex min-h-[38px] items-center justify-center rounded-lg border border-border bg-surface px-2 text-ink-secondary shadow-xs transition-colors hover:bg-surface-hover hover:text-ink cursor-pointer ${collapsed ? 'w-full' : 'w-10'}`}
        aria-label={`Chọn giao diện. Hiện tại: ${selected.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <ActiveIcon size={16} className={theme === 'light' ? 'text-amber-500' : theme === 'dark' ? 'text-blue-400' : 'text-emerald-500'} />
      </button>
      <div
        ref={menuRef}
        role="menu"
        aria-label="Chọn chế độ giao diện"
        className="invisible absolute bottom-[calc(100%+8px)] left-0 z-[80] w-40 rounded-xl border border-border bg-surface/95 p-1.5 opacity-0 shadow-2xl backdrop-blur-md"
      >
        <div className="px-2 py-1.5 text-[0.625rem] font-bold uppercase tracking-wider text-muted">Chế độ giao diện</div>
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            aria-checked={theme === value}
            onClick={() => { setTheme(value); setOpen(false); }}
            className={`flex w-full items-center gap-2.5 rounded-lg border-0 px-2.5 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${theme === value
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-transparent text-ink-secondary hover:bg-surface-hover hover:text-ink'}`}
          >
            <Icon size={15} />
            <span className="flex-1">{label}</span>
            {theme === value && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { activeOrg } = useBankOrg();
  const navigate = useNavigate();
  const layoutRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(storedWidth);
  const [collapsed, setCollapsed] = useState(storedCollapsed);
  const [isResizing, setIsResizing] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  const compact = isDesktop && collapsed;

  const isTax = user?.role === 'tax';
  const isBank = user?.role === 'bank';
  const isAdmin = user?.role === 'admin';
  const portal = user?.role || 'hkd';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-portal', portal);
    return () => {
      document.documentElement.removeAttribute('data-portal');
    };
  }, [portal]);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!isBank) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBank]);

  const groups = isBank ? bankNavGroups
    : isTax ? taxNavGroups
      : isAdmin ? adminNavGroups
        : hkdNavGroups;
  const initials = user?.full_name ? user.full_name.split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase() : 'BL';

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) { document.body.style.overflow = ''; return; }
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setMobileMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', closeOnEscape); };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const clampOnResize = () => setSidebarWidth(current => {
      const next = clampWidth(current);
      if (next !== current) localStorage.setItem(WIDTH_KEY, String(next));
      return next;
    });
    window.addEventListener('resize', clampOnResize);
    return () => window.removeEventListener('resize', clampOnResize);
  }, []);

  useEffect(() => {
    const handleLayoutWheel = (e: WheelEvent) => {
      const main = mainRef.current;
      if (!main) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      // If wheel occurs inside main, allow native scroll
      if (main.contains(target)) return;

      // If wheel occurs inside a scrollable sidebar nav that has room to scroll, let it scroll
      const scrollable = target.closest('.overflow-y-auto') as HTMLElement | null;
      if (scrollable && scrollable !== main) {
        const canScrollUp = e.deltaY < 0 && scrollable.scrollTop > 0;
        const canScrollDown = e.deltaY > 0 && scrollable.scrollTop + scrollable.clientHeight < scrollable.scrollHeight - 1;
        if (canScrollUp || canScrollDown) {
          return;
        }
      }

      // Forward wheel scroll to main container
      main.scrollTop += e.deltaY;
    };

    const handleLayoutKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && (
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        (active as HTMLElement).isContentEditable ||
        active.getAttribute('role') === 'textbox'
      )) {
        return;
      }

      const main = mainRef.current;
      if (!main) return;

      const pageStep = window.innerHeight * 0.8;

      if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        main.scrollBy({ top: pageStep, behavior: 'smooth' });
      } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        main.scrollBy({ top: -pageStep, behavior: 'smooth' });
      } else if (e.key === 'Home') {
        if (e.ctrlKey || !active || active === document.body) {
          e.preventDefault();
          main.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (e.key === 'End') {
        if (e.ctrlKey || !active || active === document.body) {
          e.preventDefault();
          main.scrollTo({ top: main.scrollHeight, behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('wheel', handleLayoutWheel, { passive: true });
    window.addEventListener('keydown', handleLayoutKeyDown);
    return () => {
      window.removeEventListener('wheel', handleLayoutWheel);
      window.removeEventListener('keydown', handleLayoutKeyDown);
    };
  }, []);

  useGSAP(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(sidebarRef.current, {
      '--sidebar-width': `${compact ? COLLAPSED_WIDTH : sidebarWidth}px`,
      duration: reduceMotion ? 0 : 0.28,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
    gsap.to('.sidebar-copy', {
      autoAlpha: compact ? 0 : 1,
      duration: reduceMotion ? 0 : 0.16,
      delay: compact || reduceMotion ? 0 : 0.1,
      ease: 'power1.out',
      overwrite: 'auto',
    });
  }, { dependencies: [compact, sidebarWidth], scope: layoutRef });

  const persistWidth = (value: number) => {
    const next = clampWidth(value);
    setSidebarWidth(next);
    localStorage.setItem(WIDTH_KEY, String(next));
    sidebarRef.current?.style.setProperty('--sidebar-width', `${next}px`);
  };

  const cleanupResizeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (cleanupResizeRef.current) {
        cleanupResizeRef.current();
      }
    };
  }, []);

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDesktop || compact) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startWidth = sidebarRef.current?.getBoundingClientRect().width || sidebarWidth;
    let latest = startWidth;
    setIsResizing(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const move = (moveEvent: PointerEvent) => {
      latest = clampWidth(startWidth + moveEvent.clientX - startX);
      sidebarRef.current?.style.setProperty('--sidebar-width', `${latest}px`);
    };
    const stop = () => {
      cleanupResizeRef.current = null;
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      persistWidth(latest);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    cleanupResizeRef.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  const resizeWithKeyboard = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    persistWidth(sidebarWidth + (event.key === 'ArrowRight' ? 16 : -16));
  };

  const toggleSidebar = () => setCollapsed(current => {
    const next = !current;
    localStorage.setItem(COLLAPSED_KEY, String(next));
    return next;
  });

  const handleLogout = () => { logout(); navigate('/login'); };
  const roleLabel = ROLE_LABELS[user?.role || ''] || user?.role;

  return (
    <div
      ref={layoutRef}
      data-portal={portal}
      className="layout-root flex h-screen h-dvh w-full max-w-full overflow-hidden bg-bg text-ink flex-col lg:flex-row"
    >
      <header className="mobile-topbar flex lg:hidden items-center justify-between min-h-[56px] h-14 px-4 bg-surface/95 backdrop-blur-md border-b border-border sticky top-0 z-30 w-full shrink-0 print:hidden" role="banner">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink hover:bg-surface-hover cursor-pointer border-none bg-transparent" onClick={() => setMobileMenuOpen(true)} aria-label="Mở menu điều hướng" aria-expanded={mobileMenuOpen}>
            <Menu size={22} />
          </button>
          <Link to="/" className="flex items-center gap-2 no-underline text-ink min-w-0">
            <span className="w-7 h-7 rounded-md bg-portal-primary text-portal-primary-text font-display font-extrabold text-xs flex items-center justify-center shrink-0">BL</span>
            <span className="font-display font-bold text-sm sm:text-base truncate">BelieveLedger</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {isBank && (
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink hover:bg-surface-hover cursor-pointer border border-border bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-portal-ring"
              aria-label="Tìm kiếm hồ sơ"
              title="Tìm kiếm hồ sơ"
            >
              <Search size={15} />
            </button>
          )}
          {!isBank && !isTax && !isAdmin && <PrivacyShieldToggle />}
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.6875rem] font-semibold border bg-portal-badge-bg text-portal-badge-text border-portal-badge-border">{roleLabel}</span>
        </div>
      </header>

      {mobileMenuOpen && <div className="mobile-backdrop fixed inset-0 bg-black/60 backdrop-blur-xs z-45 lg:hidden print:hidden" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />}

      <aside
        ref={sidebarRef}
        style={{ '--sidebar-width': `${sidebarWidth}px` } as CSSProperties}
        className={`sidebar fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] lg:w-[var(--sidebar-width)] lg:static lg:z-40 bg-surface border-r border-border flex flex-col shrink-0 transition-transform duration-200 ease-out print:hidden ${compact ? 'px-3 py-4' : 'p-4'} ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'} ${isResizing ? 'select-none' : ''}`}
        aria-modal={mobileMenuOpen ? 'true' : undefined}
        role={mobileMenuOpen ? 'dialog' : undefined}
      >
        <button type="button" onClick={toggleSidebar} className="hidden lg:inline-flex absolute top-5 -right-3 z-[60] h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-md transition-[transform,colors,box-shadow] duration-150 hover:scale-105 hover:text-ink hover:shadow-lg cursor-pointer" aria-label={compact ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} title={compact ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}>
          {compact ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>

        <div className={`flex items-center pb-4 border-b border-border mb-4 ${compact ? 'justify-center' : 'justify-between'}`}>
          <Link to={homeForRole(user?.role)} className={`flex items-center no-underline min-w-0 ${compact ? 'justify-center' : 'gap-2.5'}`} title={compact ? 'BelieveLedger' : undefined}>
            <span className="w-8 h-8 rounded-lg bg-portal-primary text-portal-primary-text font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">BL</span>
            {!compact && <div className="sidebar-copy min-w-0 overflow-hidden whitespace-nowrap">
              <span className="block font-display font-bold text-base text-ink leading-tight">BelieveLedger</span>
              <span className="block text-[0.6875rem] text-muted font-medium">{isAdmin ? PORTAL_METAS.admin.sidebarSubtitle : isTax ? PORTAL_METAS.tax.sidebarSubtitle : isBank ? PORTAL_METAS.bank.sidebarSubtitle : PORTAL_METAS.hkd.sidebarSubtitle}</span>
            </div>}
          </Link>
          <button type="button" className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-muted hover:text-ink hover:bg-surface-hover cursor-pointer border-none bg-transparent" onClick={() => setMobileMenuOpen(false)} aria-label="Đóng menu"><X size={20} /></button>
        </div>

        <nav className={`flex-1 min-h-0 pr-1 pb-6 overscroll-contain ${compact ? 'overflow-visible' : 'overflow-y-auto overflow-x-hidden'}`} aria-label="Menu chính">
          <NavGroupsList groups={groups} collapsed={compact} onItemClick={() => setMobileMenuOpen(false)} />
        </nav>

        <div className={`pt-3 border-t border-border mt-2 shrink-0 ${compact ? 'space-y-2' : 'space-y-2.5'}`}>
          {isBank && <BankOrgBadge />}
          <div className={`flex items-center ${compact ? 'justify-center' : 'gap-2.5 p-2 bg-surface-sunken border border-border rounded-lg'}`} title={compact ? `${user?.full_name} - ${roleLabel}` : undefined}>
            <div className="w-8 h-8 rounded-md font-display font-bold text-xs flex items-center justify-center shrink-0 border bg-portal-badge-bg text-portal-badge-text border-portal-badge-border">{initials}</div>
            {!compact && <div className="sidebar-copy min-w-0 flex-1">
              <span className="block text-xs font-semibold text-ink truncate" title={user?.full_name}>{user?.full_name}</span>
              <span className="block text-[0.6875rem] text-muted truncate">{isBank && activeOrg ? activeOrg.name : roleLabel}</span>
            </div>}
          </div>

          <div className={`flex items-center gap-2 ${compact ? 'flex-col' : 'justify-between'}`}>
            <ThemePicker collapsed={compact} />
            <button
              type="button"
              className={`group/logout relative inline-flex min-h-[42px] lg:min-h-[38px] items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink-secondary transition-[color,background-color,border-color,transform] duration-150 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] active:bg-rose-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:active:bg-rose-950/60 dark:focus-visible:ring-rose-400 cursor-pointer ${compact ? 'w-full' : 'flex-1'}`}
              onClick={() => {
                if (mobileMenuOpen) setMobileMenuOpen(false);
                setShowLogoutConfirm(true);
              }}
              aria-label="Đăng xuất khỏi hệ thống"
            >
              <LogOut size={15} className="shrink-0 transition-transform duration-150 ease-out group-hover/logout:translate-x-0.5" />
              {!compact && <span className="sidebar-copy">Đăng xuất</span>}
              {compact && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[70] -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-950 px-2.5 py-1.5 text-xs font-semibold text-rose-100 opacity-0 shadow-xl transition-[transform,opacity] duration-150 group-hover/logout:translate-x-0 group-hover/logout:opacity-100 group-focus-visible/logout:translate-x-0 group-focus-visible/logout:opacity-100 dark:border-rose-900/60 dark:bg-rose-950 dark:text-rose-200"
                >
                  Đăng xuất khỏi hệ thống
                </span>
              )}
            </button>
          </div>
        </div>

        {!compact && <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Thay đổi chiều rộng thanh điều hướng"
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={maxWidth()}
          aria-valuenow={Math.round(sidebarWidth)}
          tabIndex={0}
          onPointerDown={startResize}
          onKeyDown={resizeWithKeyboard}
          onDoubleClick={() => persistWidth(DEFAULT_WIDTH)}
          className={`hidden lg:flex absolute inset-y-0 -right-1.5 z-50 w-3 touch-none cursor-col-resize items-center justify-center outline-none group/resize ${isResizing ? 'bg-portal-primary/10' : ''}`}
          title="Kéo để đổi chiều rộng • Nhấp đúp để đặt lại"
        >
          <span className={`h-full w-px transition-colors ${isResizing ? 'bg-portal-primary' : 'bg-transparent group-hover/resize:bg-portal-primary-hover group-focus-visible/resize:bg-portal-ring'}`} />
          <span className={`absolute top-1/2 flex h-8 w-3 -translate-y-1/2 items-center justify-center rounded-full border bg-surface shadow-sm transition-[colors,opacity] duration-150 ${isResizing ? 'border-portal-primary text-portal-primary opacity-100' : 'border-border text-muted opacity-0 group-hover/resize:opacity-100 group-focus-visible/resize:opacity-100'}`}><GripVertical size={10} /></span>
        </div>}
      </aside>

      <main
        ref={mainRef}
        id="main-content"
        tabIndex={-1}
        className={`flex-1 min-h-0 min-w-0 w-full max-w-full overflow-y-auto overflow-x-hidden bg-bg outline-none ${!isAdmin ? 'pb-24 lg:pb-0' : 'pb-12 lg:pb-0'}`}
        role="main"
      >
        {isAdmin && (
          <div className="hidden lg:flex items-center justify-between px-8 py-3 bg-surface/85 backdrop-blur-md border-b border-border sticky top-0 z-20 print:hidden">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300" />
              <span className="font-semibold text-ink">{PORTAL_METAS.admin.topbarTitle}</span>
              <span className="text-muted font-normal">• {PORTAL_METAS.admin.topbarDescription}</span>
            </div>
          </div>
        )}
        {isBank && (
          <div className="hidden lg:flex items-center justify-between px-8 py-3 bg-surface/85 backdrop-blur-md border-b border-border sticky top-0 z-20 print:hidden">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-portal-primary" />
              <span className="font-semibold text-ink">{PORTAL_METAS.bank.topbarTitle}</span>
              <span className="text-muted font-normal">• {PORTAL_METAS.bank.topbarDescription}</span>
            </div>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface-sunken hover:bg-surface-hover text-xs text-muted hover:text-ink transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-portal-ring"
              title="Tìm kiếm hồ sơ hộ kinh doanh (Ctrl+K)"
            >
              <Search size={13} className="text-portal-text" />
              <span>Tìm hồ sơ...</span>
              <kbd className="font-mono text-[0.625rem] bg-surface border border-border px-1.5 py-0.5 rounded shadow-2xs font-semibold text-ink">
                Ctrl+K
              </kbd>
            </button>
          </div>
        )}
        {isTax && (
          <div className="hidden lg:flex items-center justify-between px-8 py-3 bg-surface/85 backdrop-blur-md border-b border-border sticky top-0 z-20 print:hidden">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-portal-primary" />
              <span className="font-semibold text-ink">{PORTAL_METAS.tax.topbarTitle}</span>
              <span className="text-muted font-normal">• {PORTAL_METAS.tax.topbarDescription}</span>
            </div>
          </div>
        )}
        {!isBank && !isTax && !isAdmin && (
          <div className="hidden lg:flex items-center justify-between px-8 py-3 bg-surface/85 backdrop-blur-md border-b border-border sticky top-0 z-20 print:hidden">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-portal-primary" />
              <span className="font-semibold text-ink">{PORTAL_METAS.hkd.topbarTitle}</span>
              <span className="text-muted font-normal">• {PORTAL_METAS.hkd.topbarDescription}</span>
            </div>
            <PrivacyShieldToggle />
          </div>
        )}
        <div className="p-4 sm:p-6 lg:p-8 min-h-[calc(100%_-_8rem)] print:p-0 print:m-0 print:min-h-0"><Outlet /></div>
        <ProjectFooter compact />
        {!isAdmin && <BottomNavigationBar role={user?.role} />}
      </main>

      {isBank && (
        <BankCommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          activeOrgId={activeOrg?.id}
        />
      )}

      <ConfirmationModal
        isOpen={showLogoutConfirm}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn kết thúc phiên làm việc? Mọi dữ liệu kê khai hoặc bộ lọc chưa lưu có thể cần được thiết lập lại."
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        isDangerous={true}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          handleLogout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
}
