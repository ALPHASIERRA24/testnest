import {
  authProvidersSchema,
  authUserSchema,
  type AuthProviders,
  type AuthUser,
  type DemoLoginInput,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
} from '@testnest/shared';
import { ApiClientError, apiFetch, getApiUrl } from '@/lib/api';

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const data = await apiFetch<{ user: unknown }>('/api/v1/auth/me');
    return authUserSchema.parse(data.user);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export async function fetchAuthProviders(): Promise<AuthProviders> {
  const data = await apiFetch<unknown>('/api/v1/auth/providers', {}, false);
  return authProvidersSchema.parse(data);
}

export async function signupWithEmail(input: SignupInput): Promise<AuthUser> {
  const data = await apiFetch<{ user: unknown }>('/api/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return authUserSchema.parse(data.user);
}

export async function loginWithEmail(input: LoginInput): Promise<AuthUser> {
  const data = await apiFetch<{ user: unknown }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return authUserSchema.parse(data.user);
}

export async function loginAsDemo(as: DemoLoginInput['as']): Promise<AuthUser> {
  const data = await apiFetch<{ user: unknown }>('/api/v1/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify({ as }),
  });
  return authUserSchema.parse(data.user);
}

export async function logoutSession(): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/v1/auth/logout', {
    method: 'POST',
  });
}

export async function verifyEmailToken(token: string): Promise<AuthUser> {
  const data = await apiFetch<{ user: unknown }>('/api/v1/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  return authUserSchema.parse(data.user);
}

export async function resendVerificationEmail(): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/v1/auth/resend-verification', {
    method: 'POST',
  });
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function confirmPasswordReset(input: ResetPasswordInput): Promise<void> {
  await apiFetch<{ ok: boolean }>('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getOAuthStartUrl(provider: 'google' | 'github' | 'linkedin'): string {
  return getApiUrl(`/api/v1/auth/${provider}`);
}
