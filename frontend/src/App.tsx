import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import PageLoader from '@/components/layout/PageLoader';
import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { SocketProvider } from '@/context/SocketContext';

const SoloTypingPage = lazy(() => import('@/features/solo/SoloTypingPage'));
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const RaceHubPage = lazy(() => import('@/features/race/RaceHubPage'));
const RaceRoomPage = lazy(() => import('@/features/race/RaceRoomPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const ProfileStatsPage = lazy(() => import('@/features/profile/ProfileStatsPage'));

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <PreferencesProvider>
        <SocketProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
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
            <Footer />
            <Toaster position="bottom-right" richColors />
          </div>
        </SocketProvider>
      </PreferencesProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;

