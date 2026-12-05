import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import PageLoader from '@/components/layout/PageLoader';
import RouteErrorBoundary from '@/components/layout/RouteErrorBoundary';
import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { SocketProvider } from '@/context/SocketContext';
import LoginPage from '@/features/auth/LoginPage';
import RegisterPage from '@/features/auth/RegisterPage';
import ProfileStatsPage from '@/features/profile/ProfileStatsPage';
import RaceHubPage from '@/features/race/RaceHubPage';
import RaceRoomPage from '@/features/race/RaceRoomPage';
import SettingsPage from '@/features/settings/SettingsPage';
import SoloTypingPage from '@/features/solo/SoloTypingPage';

const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));

const AppShell = () => {
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar />
      <RouteErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<SoloTypingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/race" element={<RaceHubPage />} />
            <Route path="/room/:roomCode" element={<RaceRoomPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<ProfileStatsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <Footer />
      <Toaster position="bottom-right" richColors />
    </div>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <PreferencesProvider>
        <SocketProvider>
          <AppShell />
        </SocketProvider>
      </PreferencesProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
