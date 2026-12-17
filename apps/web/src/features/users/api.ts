import {
  publicProfileSchema,
  type NotificationPrefs,
  type OnboardingInput,
  type ProfileData,
  type PublicProfile,
  type AuthUser,
  type UpdateProfileInput,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export interface UsernameCheckResult {
  available: boolean;
  username: string;
  reason?: string;
}

export interface MyProfileResponse {
  user: AuthUser;
  profile: ProfileData | null;
  notificationPrefs: NotificationPrefs;
}

export async function checkUsername(username: string): Promise<UsernameCheckResult> {
  return apiFetch<UsernameCheckResult>(
    `/api/v1/users/check-username?username=${encodeURIComponent(username)}`,
  );
}

export async function completeOnboarding(input: OnboardingInput): Promise<MyProfileResponse> {
  return apiFetch<MyProfileResponse>('/api/v1/me/onboarding', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function fetchMyProfile(): Promise<MyProfileResponse> {
  return apiFetch<MyProfileResponse>('/api/v1/me/profile');
}

export async function updateMyProfile(input: UpdateProfileInput): Promise<MyProfileResponse> {
  return apiFetch<MyProfileResponse>('/api/v1/me/profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function fetchPublicProfile(username: string): Promise<PublicProfile> {
  const data = await apiFetch<{ profile: unknown }>(
    `/api/v1/users/${encodeURIComponent(username)}`,
  );
  return publicProfileSchema.parse(data.profile);
}
