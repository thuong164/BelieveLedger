import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DualModeProvider } from './contexts/DualModeContext';
import { BankOrgProvider } from './contexts/BankOrgContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useAuth } from './hooks/useAuth';
import Layout from './components/layout/Layout';
import { homeForRole } from './utils/format';

// Scroll to top helper on route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Lazy loading - mỗi page một chunk, chỉ tải khi điều hướng tới
const LandingPage = lazy(() => import('./pages/landing/LandingPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/hkd/DashboardPage'));
const UploadPage = lazy(() => import('./pages/hkd/UploadPage'));
const TransactionsPage = lazy(() => import('./pages/hkd/TransactionsPage'));
const ForecastPage = lazy(() => import('./pages/hkd/ForecastPage'));
const HealthPage = lazy(() => import('./pages/hkd/HealthPage'));
const TrustPage = lazy(() => import('./pages/hkd/TrustPage'));
const PassportPage = lazy(() => import('./pages/hkd/PassportPage'));
const S1aPage = lazy(() => import('./pages/hkd/S1aPage'));
const S2aPage = lazy(() => import('./pages/hkd/S2aPage'));
const BooksTaxPage = lazy(() => import('./pages/hkd/BooksTaxPage'));
const ConsentPage = lazy(() => import('./pages/hkd/ConsentPage'));
const HkdInboxPage = lazy(() => import('./pages/hkd/HkdInboxPage'));
const BankDashboardPage = lazy(() => import('./pages/bank/BankDashboardPage'));
const BankProfilesPage = lazy(() => import('./pages/bank/BankProfilesPage'));
const BankProfileDetailPage = lazy(() => import('./pages/bank/BankProfileDetailPage'));
const BankRiskPage = lazy(() => import('./pages/bank/BankRiskPage'));
const BankRequestsPage = lazy(() => import('./pages/bank/BankRequestsPage'));
const BankHandlePage = lazy(() => import('./pages/bank/BankHandlePage'));
const BankPricingPage = lazy(() => import('./pages/bank/BankPricingPage'));
const TaxDashboardPage = lazy(() => import('./pages/tax/TaxDashboardPage'));
const TaxReportsPage = lazy(() => import('./pages/tax/TaxReportsPage'));
const TaxCompliancePage = lazy(() => import('./pages/tax/TaxCompliancePage'));
const TaxStatsPage = lazy(() => import('./pages/tax/TaxStatsPage'));
const TaxAnonymousPage = lazy(() => import('./pages/tax/TaxAnonymousPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));

function PageFallback() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="skeleton h-8 w-56 rounded-md" />
      <div className="stat-grid">
        <div className="skeleton h-24 rounded-lg" />
        <div className="skeleton h-24 rounded-lg" />
        <div className="skeleton h-24 rounded-lg" />
        <div className="skeleton h-24 rounded-lg" />
      </div>
      <div className="skeleton h-72 rounded-xl" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** Chặn route theo role - defense-in-depth (backend vẫn kiểm tra RBAC) */
function RoleRoute({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user?.role)} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AuthProvider>
          <DualModeProvider>
            <BankOrgProvider>
              <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route path="dashboard" element={<RoleRoute roles={['hkd']}><DashboardPage /></RoleRoute>} />
                <Route path="upload" element={<RoleRoute roles={['hkd']}><UploadPage /></RoleRoute>} />
                <Route path="transactions" element={<RoleRoute roles={['hkd']}><TransactionsPage /></RoleRoute>} />
                <Route path="forecast" element={<RoleRoute roles={['hkd']}><ForecastPage /></RoleRoute>} />
                <Route path="health" element={<RoleRoute roles={['hkd']}><HealthPage /></RoleRoute>} />
                <Route path="trust" element={<RoleRoute roles={['hkd']}><TrustPage /></RoleRoute>} />
                <Route path="passport" element={<RoleRoute roles={['hkd']}><PassportPage /></RoleRoute>} />
                <Route path="s1a" element={<RoleRoute roles={['hkd']}><S1aPage /></RoleRoute>} />
                <Route path="s2a" element={<RoleRoute roles={['hkd']}><S2aPage /></RoleRoute>} />
                <Route path="books" element={<RoleRoute roles={['hkd']}><BooksTaxPage /></RoleRoute>} />
                <Route path="consent" element={<RoleRoute roles={['hkd']}><ConsentPage /></RoleRoute>} />
                <Route path="inbox" element={<RoleRoute roles={['hkd']}><HkdInboxPage /></RoleRoute>} />
                <Route path="alerts" element={<Navigate to="/forecast" replace />} />
                <Route path="bank" element={<RoleRoute roles={['bank']}><BankDashboardPage /></RoleRoute>} />
                <Route path="bank/profiles" element={<RoleRoute roles={['bank']}><BankProfilesPage /></RoleRoute>} />
                <Route path="bank/profiles/:id" element={<RoleRoute roles={['bank']}><BankProfileDetailPage /></RoleRoute>} />
                <Route path="bank/risk" element={<RoleRoute roles={['bank']}><BankRiskPage /></RoleRoute>} />
                <Route path="bank/risk/:id" element={<RoleRoute roles={['bank']}><BankProfileDetailPage /></RoleRoute>} />
                <Route path="bank/requests" element={<RoleRoute roles={['bank']}><BankRequestsPage /></RoleRoute>} />
                <Route path="bank/handle" element={<RoleRoute roles={['bank']}><BankHandlePage /></RoleRoute>} />
                <Route path="bank/pricing" element={<RoleRoute roles={['bank']}><BankPricingPage /></RoleRoute>} />
                <Route path="tax" element={<RoleRoute roles={['tax']}><TaxDashboardPage /></RoleRoute>} />
                <Route path="tax/reports" element={<RoleRoute roles={['tax']}><TaxReportsPage /></RoleRoute>} />
                <Route path="tax/compliance" element={<RoleRoute roles={['tax']}><TaxCompliancePage /></RoleRoute>} />
                <Route path="tax/stats" element={<RoleRoute roles={['tax']}><TaxStatsPage /></RoleRoute>} />
                <Route path="tax/anonymous" element={<RoleRoute roles={['tax']}><TaxAnonymousPage /></RoleRoute>} />
                <Route path="admin" element={<RoleRoute roles={['admin']}><AdminPage /></RoleRoute>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
              </Suspense>
            </BankOrgProvider>
          </DualModeProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
