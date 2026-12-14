import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CreditCard, BookOpen,
  Building2, AlertTriangle, MessageSquare, ClipboardList, Shield, BarChart3,
} from 'lucide-react';

interface BottomNavigationBarProps {
  role?: string;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  matchPrefixes?: string[];
  exact?: boolean;
}

const HKD_NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Bàn làm việc', icon: LayoutDashboard, matchPrefixes: ['/dashboard'] },
  { to: '/books', label: 'Sổ sách', icon: BookOpen, matchPrefixes: ['/books', '/s1a', '/s2a'] },
  { to: '/passport', label: 'Tín dụng', icon: CreditCard, matchPrefixes: ['/passport'] },
  { to: '/inbox', label: 'Hộp thư', icon: MessageSquare, matchPrefixes: ['/inbox'] },
];

const BANK_NAV_ITEMS: NavItem[] = [
  { to: '/bank', label: 'Bàn làm việc', icon: LayoutDashboard, exact: true },
  { to: '/bank/profiles', label: 'Hồ sơ', icon: Building2, matchPrefixes: ['/bank/profiles'] },
  { to: '/bank/requests', label: 'Hàng đợi', icon: MessageSquare, matchPrefixes: ['/bank/requests'] },
  { to: '/bank/risk', label: 'Rủi ro', icon: AlertTriangle, matchPrefixes: ['/bank/risk'] },
];

const TAX_NAV_ITEMS: NavItem[] = [
  { to: '/tax', label: 'Bàn làm việc', icon: LayoutDashboard, exact: true },
  { to: '/tax/reports', label: 'Sổ sách', icon: ClipboardList, matchPrefixes: ['/tax/reports'] },
  { to: '/tax/compliance', label: 'Tuân thủ', icon: Shield, matchPrefixes: ['/tax/compliance'] },
  { to: '/tax/stats', label: 'Thống kê', icon: BarChart3, matchPrefixes: ['/tax/stats', '/tax/anonymous'] },
];

export const BottomNavigationBar: React.FC<BottomNavigationBarProps> = ({ role }) => {
  const { pathname } = useLocation();
  const isBank = role === 'bank';
  const isTax = role === 'tax';

  const navItems = isBank ? BANK_NAV_ITEMS : isTax ? TAX_NAV_ITEMS : HKD_NAV_ITEMS;
  const activeTextColor = 'text-portal-text font-bold scale-105';
  const activeBgColor = 'bg-portal-light';

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-border shadow-lg pb-[env(safe-area-inset-bottom)] print:hidden"
      role="navigation"
      aria-label="Thanh điều hướng chính di động"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map(({ to, label, icon: Icon, exact, matchPrefixes }) => {
          const isActive = exact || to === '/bank' || to === '/tax'
            ? pathname === to || pathname === `${to}/`
            : matchPrefixes
              ? matchPrefixes.some(prefix => pathname.startsWith(prefix))
              : pathname.startsWith(to);

          return (
            <NavLink
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center flex-1 min-h-[48px] min-w-[48px] py-1 rounded-xl text-[0.6875rem] font-semibold transition-colors duration-150 select-none no-underline ${
                isActive
                  ? activeTextColor
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <div
                className={`p-1 rounded-lg transition-colors ${
                  isActive ? activeBgColor : ''
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="mt-0.5 tracking-tight truncate">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigationBar;
