import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  updateProfileSchema,
  USER_ROLES,
  type NotificationPrefs,
  type UpdateProfileInput,
  type UserRole,
} from '@testnest/shared';
import { Download, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_QUERY_KEY } from '@/features/auth/useAuth';
import { deleteMyAccount, exportMyData } from '@/features/launch/api';
import { fetchMyProfile, updateMyProfile } from '@/features/users/api';
import {
  ProfileMatchingFields,
  type ProfileFieldValues,
} from '@/features/users/ProfileMatchingFields';
import { ApiClientError } from '@/lib/api';

const ROLE_LABELS: Record<UserRole, string> = {
  FOUNDER: 'Founder',
  TESTER: 'Tester',
  BOTH: 'Both Founder & Tester',
};

export function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['me', 'profile'],
    queryFn: fetchMyProfile,
  });

  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('BOTH');
  const [username, setUsername] = useState('');
  const [profile, setProfile] = useState<ProfileFieldValues>({
    ageGroup: 'AGE_25_34',
    city: '',
    state: '',
    profession: 'SOFTWARE_IT',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: [],
    problems: [],
    bio: '',
    college: '',
    company: '',
    linkedinUrl: '',
  });
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    emailMatches: true,
    emailCheckins: true,
    emailReplies: true,
    emailDigest: 'WEEKLY',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ProfileFieldValues, string>>>(
    {},
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleExportData = async () => {
    setErrorMessage(null);
    setExporting(true);
    try {
      const payload = await exportMyData();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'testnest-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage('Personal data export downloaded.');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Unable to export personal data.',
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'DELETE') {
      setErrorMessage('Type DELETE to confirm permanent account deletion.');
      return;
    }
    setErrorMessage(null);
    setDeleting(true);
    try {
      await deleteMyAccount();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.clear();
      navigate('/');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Unable to delete account right now.',
      );
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!data) return;
    setName(data.user.name ?? '');
    setRole(data.user.role);
    setUsername(data.user.username ?? '');
    setPrefs(data.notificationPrefs);
    if (data.profile) {
      setProfile({
        ageGroup: data.profile.ageGroup,
        city: data.profile.city,
        state: data.profile.state,
        profession: data.profile.profession,
        lifeStage: data.profile.lifeStage,
        interests: data.profile.interests,
        problems: data.profile.problems,
        bio: data.profile.bio ?? '',
        college: data.profile.college ?? '',
        company: data.profile.company ?? '',
        linkedinUrl: data.profile.linkedinUrl ?? '',
      });
    }
  }, [data]);

  const updateField = <K extends keyof ProfileFieldValues>(
    field: K,
    value: ProfileFieldValues[K],
  ) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const payload: UpdateProfileInput = {
      name: name.trim() || undefined,
      role,
      username: username.trim().toLowerCase(),
      ...profile,
      notificationPrefs: prefs,
    };

    const parsed = updateProfileSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        city: flat.city?.[0],
        state: flat.state?.[0],
        interests: flat.interests?.[0],
        problems: flat.problems?.[0],
        bio: flat.bio?.[0],
        linkedinUrl: flat.linkedinUrl?.[0],
      });
      setErrorMessage('Please fix the highlighted fields before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateMyProfile(parsed.data);
      queryClient.setQueryData(AUTH_QUERY_KEY, updated.user);
      queryClient.setQueryData(['me', 'profile'], updated);
      setStatusMessage('Settings saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Unable to save settings right now.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl tracking-tight">Settings</h1>
            <p className="text-sm text-muted">
              Update your role, matching profile, and notification preferences.
            </p>
          </div>
          {data?.user.username && (
            <Link
              to={`/u/${data.user.username}`}
              className="text-sm font-medium text-accent hover:underline"
            >
              View public profile →
            </Link>
          )}
        </div>

        {isLoading && (
          <Card>
            <CardContent className="py-8 text-sm text-muted">Loading your settings...</CardContent>
          </Card>
        )}

        {isError && (
          <Card>
            <CardContent className="py-8 text-sm text-danger">
              Could not load your profile settings. Please refresh and try again.
            </CardContent>
          </Card>
        )}

        {data && (
          <form onSubmit={handleSave} className="space-y-6" noValidate>
            {data.user.isDemo && (
              <div className="rounded-lg border border-leaf/25 bg-lotus/60 px-4 py-3 text-sm text-ink">
                Demo accounts cannot edit profile settings, export data, or delete accounts.{' '}
                <Link to="/signup" className="font-bold text-leaf underline hover:text-ink">
                  Sign up to do this for real.
                </Link>
              </div>
            )}
            {statusMessage && (
              <div className="rounded-lg border border-lime bg-lime/25 px-4 py-3 text-sm text-ink">
                {statusMessage}
              </div>
            )}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-danger bg-white px-4 py-3 text-sm text-danger"
              >
                {errorMessage}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Account</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="settings-name">Full name</Label>
                    <Input
                      id="settings-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="settings-username">Username</Label>
                    <Input
                      id="settings-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-role">Role</Label>
                  <select
                    id="settings-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Matching Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <ProfileMatchingFields
                  values={profile}
                  onChange={updateField}
                  errors={fieldErrors}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={prefs.emailMatches}
                    onChange={(e) => setPrefs((p) => ({ ...p, emailMatches: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>New idea matches</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={prefs.emailCheckins}
                    onChange={(e) => setPrefs((p) => ({ ...p, emailCheckins: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>Prototype check-in reminders</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={prefs.emailReplies}
                    onChange={(e) => setPrefs((p) => ({ ...p, emailReplies: e.target.checked }))}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>Comment replies &amp; iteration updates</span>
                </label>
                <div className="pt-2 space-y-1.5">
                  <Label htmlFor="settings-digest">Digest frequency</Label>
                  <select
                    id="settings-digest"
                    value={prefs.emailDigest}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        emailDigest: e.target.value as NotificationPrefs['emailDigest'],
                      }))
                    }
                    className="flex h-10 w-full max-w-xs rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <option value="WEEKLY">Weekly (Mon 09:00 IST)</option>
                    <option value="DAILY">Daily</option>
                    <option value="NONE">Off</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save settings'}
              </Button>
            </div>
          </form>
        )}

        {data && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Privacy &amp; Your Data (India DPDP)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted">
                Your profile attributes are used strictly for audience matching and aggregated
                segment reports. Download a machine-readable JSON copy of your data anytime, or
                permanently delete your personal details.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleExportData()}
                  disabled={exporting}
                >
                  <Download className="h-4 w-4" />
                  {exporting ? 'Preparing JSON...' : 'Download my data (JSON)'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteOpen((v) => !v)}
                  className="text-danger hover:bg-petal"
                >
                  <Trash2 className="h-4 w-4" /> Delete my account
                </Button>
              </div>

              {deleteOpen && (
                <div className="space-y-3 rounded-lg border border-danger bg-white p-4">
                  <p className="text-xs text-danger">
                    This permanently deletes your personal profile, login credentials, matches, and
                    notifications while preserving anonymized reviews in aggregate reports. Type{' '}
                    <strong>DELETE</strong> below to confirm.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="Type DELETE"
                      className="max-w-xs bg-surface"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={deleting}
                      onClick={() => void handleDeleteAccount()}
                      className="border-danger bg-danger text-white hover:bg-danger/90"
                    >
                      {deleting ? 'Deleting...' : 'Confirm permanent deletion'}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
