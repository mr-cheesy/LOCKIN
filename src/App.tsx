import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { LoadingScreen } from '@/components/common/LoadingScreen'
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from '@/components/common/ProtectedRoute'
import { ScrollToTop } from '@/components/common/ScrollToTop'
import { AuthProvider } from '@/contexts/AuthContext'
import { FocusTimerProvider } from '@/contexts/FocusTimerContext'
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext'
import { WorkspaceProvider } from '@/contexts/WorkspaceContext'

// Public Pages (lazy-loaded for fast initial paint & clean code splitting)
const LandingPage = lazy(() => import('@/pages/public/Landing'))
const AboutPage = lazy(() => import('@/pages/public/About'))
const ContactPage = lazy(() => import('@/pages/public/Contact'))
const PrivacyPage = lazy(() => import('@/pages/public/Privacy'))
const TermsPage = lazy(() => import('@/pages/public/Terms'))

// Auth Pages
const LoginPage = lazy(() => import('@/pages/auth/Login'))
const SignupPage = lazy(() => import('@/pages/auth/Signup'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPassword'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPassword'))

// Authenticated App Pages
const HomePage = lazy(() => import('@/pages/app/Home'))
const TasksPage = lazy(() => import('@/pages/app/Tasks'))
const FocusPage = lazy(() => import('@/pages/app/Focus'))
const RankingsPage = lazy(() => import('@/pages/app/Rankings'))
const ProgressPage = lazy(() => import('@/pages/app/Progress'))
const ProfilePage = lazy(() => import('@/pages/app/Profile'))
const SettingsPage = lazy(() => import('@/pages/app/Settings'))
const NotificationsPage = lazy(() => import('@/pages/app/Notifications'))
const HelpPage = lazy(() => import('@/pages/app/Help'))
const NotFoundPage = lazy(() => import('@/pages/NotFound'))

function ThemedToaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      offset={{ bottom: '20px', right: '20px' }}
      mobileOffset={{ bottom: '76px', left: '16px', right: '16px' }}
      toastOptions={{
        className:
          '!rounded-xl !border !border-border !bg-card !text-foreground !shadow-xl lg:!mb-0 !mb-14',
      }}
    />
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkspaceProvider>
          <FocusTimerProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Suspense fallback={<LoadingScreen />}>
                <Routes>
                  {/* Public Website */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/help" element={<HelpPage />} />

                  {/* Authentication */}
                  <Route
                    path="/login"
                    element={
                      <PublicOnlyRoute>
                        <LoginPage />
                      </PublicOnlyRoute>
                    }
                  />
                  <Route
                    path="/signup"
                    element={
                      <PublicOnlyRoute>
                        <SignupPage />
                      </PublicOnlyRoute>
                    }
                  />
                  <Route
                    path="/forgot-password"
                    element={
                      <PublicOnlyRoute>
                        <ForgotPasswordPage />
                      </PublicOnlyRoute>
                    }
                  />
                  <Route
                    path="/reset-password"
                    element={<ResetPasswordPage />}
                  />

                  {/* Authenticated Application */}
                  <Route
                    path="/app"
                    element={
                      <ProtectedRoute>
                        <HomePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/tasks"
                    element={
                      <ProtectedRoute>
                        <TasksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/focus"
                    element={
                      <ProtectedRoute>
                        <FocusPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/rankings"
                    element={
                      <ProtectedRoute>
                        <RankingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/progress"
                    element={
                      <ProtectedRoute>
                        <ProgressPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* 404 Fallback */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
              <ThemedToaster />
            </BrowserRouter>
          </FocusTimerProvider>
        </WorkspaceProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
