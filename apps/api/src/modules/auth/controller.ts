import crypto from 'node:crypto';
import type { CookieOptions, NextFunction, Request, Response } from 'express';
import type {
  DemoLoginInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
  VerifyEmailInput,
} from '@testnest/shared';
import { env } from '../../config/env.js';
import { DEMO_SESSION_COOKIE_NAME } from '../../lib/demo.js';
import { generateOpaqueToken } from '../../lib/jwt.js';
import {
  ACCESS_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  buildAuthorizationUrl,
  exchangeCodeForProfile,
  getAvailableProviders,
  parseProviderParam,
} from './oauth.js';
import * as authService from './service.js';

const isProd = env.NODE_ENV === 'production';

function getAccessCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 15 * 60 * 1000,
  };
}

function getRefreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
}

function getOAuthStateCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 10 * 60 * 1000,
  };
}

function setSessionCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
}

function getDemoSessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

function clearSessionCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
  res.clearCookie(DEMO_SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  });
}

export async function signupController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.signup(req.body as SignupInput);
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.status(201).json({ user: result.user });
  } catch (err) {
    next(err);
  }
}

export async function demoLoginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { as } = req.body as DemoLoginInput;
    const result = await authService.demoLogin(as);
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.cookie(DEMO_SESSION_COOKIE_NAME, crypto.randomUUID(), getDemoSessionCookieOptions());
    res.status(200).json({ user: result.user });
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.login(req.body as LoginInput);
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json({ user: result.user });
  } catch (err) {
    next(err);
  }
}

export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await authService.refreshSession(rawRefresh);
    setSessionCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json({ user: result.user });
  } catch (err) {
    clearSessionCookies(res);
    next(err);
  }
}

export async function logoutController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await authService.logout(rawRefresh);
    clearSessionCookies(res);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { token } = req.body as VerifyEmailInput;
    const user = await authService.verifyEmail(token);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function resendVerificationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await authService.resendVerification(req.authUser!.id);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function forgotPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email } = req.body as ForgotPasswordInput;
    await authService.forgotPassword(email);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function resetPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await authService.resetPassword(req.body as ResetPasswordInput);
    clearSessionCookies(res);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export function meController(req: Request, res: Response): void {
  if (!req.authUser) {
    res.status(200).json({ user: null });
    return;
  }
  const { demoSessionId: _sid, ...publicUser } = req.authUser;
  res.status(200).json({ user: publicUser });
}

export function providersController(_req: Request, res: Response): void {
  res.status(200).json(getAvailableProviders());
}

export function oauthStartController(req: Request, res: Response, next: NextFunction): void {
  try {
    const providerParam = String(req.params.provider ?? '');
    const provider = parseProviderParam(providerParam);
    if (!provider) {
      next(new AppError(404, 'UNKNOWN_PROVIDER', 'Unsupported OAuth provider'));
      return;
    }

    const state = generateOpaqueToken();
    const url = buildAuthorizationUrl(provider, state);
    res.cookie(OAUTH_STATE_COOKIE_NAME, `${provider}:${state}`, getOAuthStateCookieOptions());
    res.redirect(url);
  } catch (err) {
    if (err instanceof AppError && err.code === 'PROVIDER_NOT_CONFIGURED') {
      const accept = req.headers.accept ?? '';
      if (accept.includes('text/html')) {
        res.redirect(`${env.WEB_URL}/login?error=provider_not_configured`);
        return;
      }
    }
    next(err);
  }
}

export async function oauthCallbackController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const provider = parseProviderParam(String(req.params.provider ?? ''));
    if (!provider) {
      next(new AppError(404, 'UNKNOWN_PROVIDER', 'Unsupported OAuth provider'));
      return;
    }

    const oauthError = req.query.error;
    if (typeof oauthError === 'string') {
      res.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: '/api/v1/auth' });
      res.redirect(`${env.WEB_URL}/login?error=${encodeURIComponent(oauthError)}`);
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const cookieVal = req.cookies?.[OAUTH_STATE_COOKIE_NAME] as string | undefined;
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: '/api/v1/auth' });

    if (!code || !state || cookieVal !== `${provider}:${state}`) {
      res.redirect(`${env.WEB_URL}/login?error=oauth_state_mismatch`);
      return;
    }

    const profile = await exchangeCodeForProfile(provider, code);
    const session = await authService.handleOAuthLogin(profile);
    setSessionCookies(res, session.accessToken, session.refreshToken);

    const destination = session.user.onboardingCompleted ? '/' : '/onboarding';
    res.redirect(`${env.WEB_URL}${destination}`);
  } catch (err) {
    if (err instanceof AppError) {
      res.redirect(`${env.WEB_URL}/login?error=${encodeURIComponent(err.code)}`);
      return;
    }
    next(err);
  }
}
