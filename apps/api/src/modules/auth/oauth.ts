import type { AuthProvider } from '@testnest/shared';
import { env, isDemoModeEnabled } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

export interface OAuthProfile {
  provider: AuthProvider;
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  avatarUrl: string | null;
}

interface ProviderConfig {
  clientId?: string;
  clientSecret?: string;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string;
}

function getProviderConfig(provider: AuthProvider): ProviderConfig {
  switch (provider) {
    case 'GOOGLE':
      return {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        scopes: 'openid email profile',
      };
    case 'GITHUB':
      return {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
        authorizeUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        scopes: 'read:user user:email',
      };
    case 'LINKEDIN':
      return {
        clientId: env.LINKEDIN_CLIENT_ID,
        clientSecret: env.LINKEDIN_CLIENT_SECRET,
        authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
        tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
        scopes: 'openid profile email',
      };
  }
}

export function getAvailableProviders() {
  const google = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const github = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
  const linkedin = Boolean(env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET);
  return { google, github, linkedin, demoMode: isDemoModeEnabled() };
}

export function parseProviderParam(raw: string): AuthProvider | null {
  const upper = raw.toUpperCase();
  if (upper === 'GOOGLE' || upper === 'GITHUB' || upper === 'LINKEDIN') {
    return upper;
  }
  return null;
}

export function getCallbackUrl(provider: AuthProvider): string {
  return `${env.API_URL}/api/v1/auth/${provider.toLowerCase()}/callback`;
}

export function buildAuthorizationUrl(provider: AuthProvider, state: string): string {
  const cfg = getProviderConfig(provider);
  if (!cfg.clientId || !cfg.clientSecret) {
    throw new AppError(503, 'PROVIDER_NOT_CONFIGURED', `${provider} sign-in is not configured yet`);
  }

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: getCallbackUrl(provider),
    response_type: 'code',
    scope: cfg.scopes,
    state,
  });

  if (provider === 'GOOGLE') {
    params.set('prompt', 'select_account');
  }

  return `${cfg.authorizeUrl}?${params.toString()}`;
}

export async function exchangeCodeForProfile(
  provider: AuthProvider,
  code: string,
): Promise<OAuthProfile> {
  const cfg = getProviderConfig(provider);
  if (!cfg.clientId || !cfg.clientSecret) {
    throw new AppError(503, 'PROVIDER_NOT_CONFIGURED', `${provider} sign-in is not configured yet`);
  }

  const tokenParams = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code,
    redirect_uri: getCallbackUrl(provider),
    grant_type: 'authorization_code',
  });

  const tokenRes = await fetch(cfg.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: tokenParams.toString(),
  });

  if (!tokenRes.ok) {
    throw new AppError(401, 'OAUTH_TOKEN_ERROR', 'Failed to exchange OAuth authorization code');
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    throw new AppError(401, 'OAUTH_TOKEN_ERROR', 'OAuth provider did not return an access token');
  }

  if (provider === 'GOOGLE') {
    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!userRes.ok) {
      throw new AppError(401, 'OAUTH_PROFILE_ERROR', 'Failed to fetch Google profile');
    }
    const profile = (await userRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    if (!profile.sub || !profile.email) {
      throw new AppError(400, 'OAUTH_MISSING_EMAIL', 'Google account did not provide an email');
    }
    return {
      provider: 'GOOGLE',
      providerAccountId: profile.sub,
      email: profile.email.toLowerCase(),
      emailVerified: Boolean(profile.email_verified),
      name: profile.name ?? null,
      avatarUrl: profile.picture ?? null,
    };
  }

  if (provider === 'GITHUB') {
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'TestNest-App',
    };
    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers }),
      fetch('https://api.github.com/user/emails', { headers }),
    ]);

    if (!userRes.ok) {
      throw new AppError(401, 'OAUTH_PROFILE_ERROR', 'Failed to fetch GitHub profile');
    }
    const ghUser = (await userRes.json()) as {
      id?: number;
      name?: string;
      login?: string;
      avatar_url?: string;
      email?: string | null;
    };

    let email = ghUser.email ?? null;
    let emailVerified = false;
    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primaryVerified = emails.find((e) => e.primary && e.verified);
      const anyVerified = emails.find((e) => e.verified);
      const chosen = primaryVerified ?? anyVerified;
      if (chosen) {
        email = chosen.email;
        emailVerified = chosen.verified;
      }
    }

    if (!ghUser.id || !email) {
      throw new AppError(
        400,
        'OAUTH_MISSING_EMAIL',
        'GitHub account did not provide a verified email',
      );
    }

    return {
      provider: 'GITHUB',
      providerAccountId: String(ghUser.id),
      email: email.toLowerCase(),
      emailVerified,
      name: ghUser.name ?? ghUser.login ?? null,
      avatarUrl: ghUser.avatar_url ?? null,
    };
  }

  // LINKEDIN OpenID Connect
  const liRes = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!liRes.ok) {
    throw new AppError(401, 'OAUTH_PROFILE_ERROR', 'Failed to fetch LinkedIn profile');
  }
  const liUser = (await liRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!liUser.sub || !liUser.email) {
    throw new AppError(400, 'OAUTH_MISSING_EMAIL', 'LinkedIn account did not provide an email');
  }

  return {
    provider: 'LINKEDIN',
    providerAccountId: liUser.sub,
    email: liUser.email.toLowerCase(),
    emailVerified: liUser.email_verified ?? true,
    name: liUser.name ?? null,
    avatarUrl: liUser.picture ?? null,
  };
}
