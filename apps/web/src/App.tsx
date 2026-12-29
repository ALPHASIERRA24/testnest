import { Route, Routes } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { OnboardingGuard, RequireOnboardedIfSignedIn } from '@/app/RouteGuards';
import { AdminPage } from '@/pages/AdminPage';
import { CheckInPage } from '@/pages/CheckInPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { FeedPage } from '@/pages/FeedPage';
import { HomePage } from '@/pages/HomePage';
import { IdeaDetailPage } from '@/pages/IdeaDetailPage';
import { IdeaEditorPage } from '@/pages/IdeaEditorPage';
import { IdeaReportPage } from '@/pages/IdeaReportPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { PublicProfilePage } from '@/pages/PublicProfilePage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SharedReportPage } from '@/pages/SharedReportPage';
import { SignupPage } from '@/pages/SignupPage';
import { TermsPage } from '@/pages/TermsPage';
import { TestsPage } from '@/pages/TestsPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';

export function AppRoutes() {
  return (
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
  );
}

export function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}
