import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { OnboardingGuard, RequireOnboardedIfSignedIn } from '@/app/RouteGuards';
import { BrandStatusState } from '@/components/ui/brand-state';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';

const AdminPage = lazy(() => import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const CheckInPage = lazy(() =>
  import('@/pages/CheckInPage').then((m) => ({ default: m.CheckInPage })),
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ExplorePage = lazy(() =>
  import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage })),
);
const FeedPage = lazy(() => import('@/pages/FeedPage').then((m) => ({ default: m.FeedPage })));
const IdeaDetailPage = lazy(() =>
  import('@/pages/IdeaDetailPage').then((m) => ({ default: m.IdeaDetailPage })),
);
const IdeaEditorPage = lazy(() =>
  import('@/pages/IdeaEditorPage').then((m) => ({ default: m.IdeaEditorPage })),
);
const IdeaReportPage = lazy(() =>
  import('@/pages/IdeaReportPage').then((m) => ({ default: m.IdeaReportPage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const PrivacyPage = lazy(() =>
  import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);
const PublicProfilePage = lazy(() =>
  import('@/pages/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const ReviewPage = lazy(() =>
  import('@/pages/ReviewPage').then((m) => ({ default: m.ReviewPage })),
);
const SearchPage = lazy(() =>
  import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const SharedReportPage = lazy(() =>
  import('@/pages/SharedReportPage').then((m) => ({ default: m.SharedReportPage })),
);
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const TestsPage = lazy(() => import('@/pages/TestsPage').then((m) => ({ default: m.TestsPage })));
const VerifyEmailPage = lazy(() =>
  import('@/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-petal px-4">
      <BrandStatusState loading message="Loading TestNest..." />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route
          path="/"
          element={
            <RequireOnboardedIfSignedIn>
              <HomePage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route
          path="/onboarding"
          element={
            <OnboardingGuard>
              <OnboardingPage />
            </OnboardingGuard>
          }
        />
        <Route
          path="/explore"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <ExplorePage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/feed"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <FeedPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/search"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <SearchPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/new"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <IdeaEditorPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/:id/edit"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <IdeaEditorPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/:id/review"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <ReviewPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/:id/checkin/:n"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <CheckInPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/tests"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <TestsPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <NotificationsPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <AdminPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/:id"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <IdeaDetailPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <DashboardPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/ideas/:id/report"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <IdeaReportPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route path="/r/:token" element={<SharedReportPage />} />
        <Route
          path="/settings"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <SettingsPage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="/u/:username"
          element={
            <RequireOnboardedIfSignedIn requireLogin>
              <PublicProfilePage />
            </RequireOnboardedIfSignedIn>
          }
        />
        <Route
          path="*"
          element={
            <RequireOnboardedIfSignedIn>
              <HomePage />
            </RequireOnboardedIfSignedIn>
          }
        />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}
