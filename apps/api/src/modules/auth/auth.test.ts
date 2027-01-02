import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { CREDITS } from '@testnest/shared';
import { createApp } from '../../app.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';
import { createAuthRateLimiter } from '../../middleware/rateLimit.js';
import { handleOAuthLogin } from './service.js';

describe('Auth module (/api/v1/auth)', () => {
  const app = createApp();
  const createdEmails: string[] = [];

  beforeEach(() => {
    testOutbox.length = 0;
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  it('rejects underage or short-password signups with 400', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send({
      name: 'Aditya',
      email: 'underage@testnest.dev',
      password: 'short',
      acceptedTerms: false,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('supports full signup -> verify -> me -> login -> refresh rotation -> reset -> logout flow', async () => {
    const email = `auth-flow-${Date.now()}@testnest.dev`;
    createdEmails.push(email);

    const agent = request.agent(app);

    // 1. Signup
    const signupRes = await agent.post('/api/v1/auth/signup').send({
      name: 'Rohan Kulkarni',
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });

    expect(signupRes.status).toBe(201);
    expect(signupRes.body.user.email).toBe(email);
    expect(signupRes.body.user.emailVerified).toBe(false);
    expect(signupRes.body.user.onboardingCompleted).toBe(false);

    // Verify signup bonus credits were recorded in CreditLedger
    const ledger = await prisma.creditLedger.findMany({
      where: { userId: signupRes.body.user.id },
    });
    expect(ledger).toHaveLength(1);
    expect(ledger[0]?.amount).toBe(CREDITS.SIGNUP_BONUS);
    expect(ledger[0]?.reason).toBe('SIGNUP_BONUS');

    // Duplicate email rejected with 409
    const dupRes = await request(app).post('/api/v1/auth/signup').send({
      name: 'Duplicate',
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_TAKEN');

    // 2. Protected /me works with cookie; fails without cookie
    const unauthMe = await request(app).get('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(email);

    // 3. Verify email using token from testOutbox
    expect(testOutbox).toHaveLength(1);
    const verifyUrl = new URL(testOutbox[0]!.actionUrl);
    const verifyToken = verifyUrl.searchParams.get('token');
    expect(verifyToken).toBeTruthy();

    const verifyRes = await agent.post('/api/v1/auth/verify-email').send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.user.emailVerified).toBe(true);

    // Reusing verification token fails
    const verifyAgain = await agent.post('/api/v1/auth/verify-email').send({ token: verifyToken });
    expect(verifyAgain.status).toBe(400);

    // 4. Logout & Login
    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get('/api/v1/auth/me');
    expect(afterLogoutMe.status).toBe(401);

    const badLogin = await agent.post('/api/v1/auth/login').send({
      email,
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await agent.post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    expect(goodLogin.status).toBe(200);
    const loginSetCookies = goodLogin.headers['set-cookie'] as unknown as string[];
    const initialRefreshCookie = loginSetCookies.find((c) => c.startsWith('tn_refresh='));
    expect(initialRefreshCookie).toBeDefined();

    // 5. Refresh token rotation & replay detection
    const refreshRes = await agent.post('/api/v1/auth/refresh');
    expect(refreshRes.status).toBe(200);

    // Replay the old refresh cookie -> 401 and revokes active session too
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', initialRefreshCookie!);
    expect(replayRes.status).toBe(401);

    const revokedRefreshRes = await agent.post('/api/v1/auth/refresh');
    expect(revokedRefreshRes.status).toBe(401);

    // 6. Forgot password & Reset password
    testOutbox.length = 0;
    const forgotRes = await request(app).post('/api/v1/auth/forgot-password').send({ email });
    expect(forgotRes.status).toBe(200);
    expect(testOutbox).toHaveLength(1);

    const resetToken = new URL(testOutbox[0]!.actionUrl).searchParams.get('token');
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: resetToken,
      password: 'NewStrongPassword99!',
    });
    expect(resetRes.status).toBe(200);

    const oldPwLogin = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    expect(oldPwLogin.status).toBe(401);

    const newPwLogin = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'NewStrongPassword99!',
    });
    expect(newPwLogin.status).toBe(200);
  }, 60000);

  it('allows only one success when two refreshes run in parallel with the same token', async () => {
    const email = `auth-race-${Date.now()}@testnest.dev`;
    createdEmails.push(email);

    const signupRes = await request(app).post('/api/v1/auth/signup').send({
      name: 'Race Tester',
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });
    expect(signupRes.status).toBe(201);

    const cookies = signupRes.headers['set-cookie'] as unknown as string[];
    const refreshCookie = cookies.find((c) => c.startsWith('tn_refresh='));
    expect(refreshCookie).toBeDefined();

    const [res1, res2] = await Promise.all([
      request(app).post('/api/v1/auth/refresh').set('Cookie', refreshCookie!),
      request(app).post('/api/v1/auth/refresh').set('Cookie', refreshCookie!),
    ]);

    const results = [res1, res2];
    const successes = results.filter((r) => r.status === 200);
    const failures = results.filter((r) => r.status === 401);

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0]!.body.error.code).toBe('INVALID_REFRESH_TOKEN');
  });

  it('links OAuth accounts by verified email and awards LinkedIn Verified badge', async () => {
    const email = `oauth-link-${Date.now()}@testnest.dev`;
    createdEmails.push(email);

    const googleSession = await handleOAuthLogin({
      provider: 'GOOGLE',
      providerAccountId: `g-${Date.now()}`,
      email,
      emailVerified: true,
      name: 'Neha Sharma',
      avatarUrl: null,
    });
    expect(googleSession.user.emailVerified).toBe(true);
    expect(googleSession.user.linkedinVerified).toBe(false);

    // Same verified email via LinkedIn links to the same user and grants linkedinVerified
    const linkedinSession = await handleOAuthLogin({
      provider: 'LINKEDIN',
      providerAccountId: `li-${Date.now()}`,
      email,
      emailVerified: true,
      name: 'Neha Sharma',
      avatarUrl: null,
    });
    expect(linkedinSession.user.id).toBe(googleSession.user.id);
    expect(linkedinSession.user.linkedinVerified).toBe(true);

    const providersRes = await request(app).get('/api/v1/auth/providers');
    expect(providersRes.status).toBe(200);
    expect(typeof providersRes.body.google).toBe('boolean');
    expect(typeof providersRes.body.github).toBe('boolean');
    expect(typeof providersRes.body.linkedin).toBe('boolean');
  });

  it('returns 503 for unconfigured OAuth provider or redirects to authorize URL when configured', async () => {
    const res = await request(app).get('/api/v1/auth/linkedin');
    expect([302, 503]).toContain(res.status);
    if (res.status === 503) {
      expect(res.body.error.code).toBe('PROVIDER_NOT_CONFIGURED');
    }
  });

  it('enforces rate limiting (429) after max requests per minute', async () => {
    process.env.ENABLE_RATE_LIMIT_TEST = 'true';
    try {
      const miniApp = express();
      miniApp.post('/limited', createAuthRateLimiter(2), (_req, res) => {
        res.status(200).json({ ok: true });
      });

      expect((await request(miniApp).post('/limited')).status).toBe(200);
      expect((await request(miniApp).post('/limited')).status).toBe(200);
      const third = await request(miniApp).post('/limited');
      expect(third.status).toBe(429);
      expect(third.body.error.code).toBe('RATE_LIMITED');
    } finally {
      delete process.env.ENABLE_RATE_LIMIT_TEST;
    }
  });

  it('tracks separate rate-limit counters per client IP when trust proxy is enabled', async () => {
    process.env.ENABLE_RATE_LIMIT_TEST = 'true';
    try {
      const miniApp = express();
      miniApp.set('trust proxy', 1);
      miniApp.post('/limited-ip', createAuthRateLimiter(2), (req, res) => {
        res.status(200).json({ ok: true, ip: req.ip });
      });

      const firstIp1 = await request(miniApp)
        .post('/limited-ip')
        .set('X-Forwarded-For', '203.0.113.10');
      expect(firstIp1.status).toBe(200);
      expect(firstIp1.body.ip).toBe('203.0.113.10');

      expect(
        (await request(miniApp).post('/limited-ip').set('X-Forwarded-For', '203.0.113.10')).status,
      ).toBe(200);
      expect(
        (await request(miniApp).post('/limited-ip').set('X-Forwarded-For', '203.0.113.10')).status,
      ).toBe(429);

      // A second client behind the same proxy still succeeds
      const ip2Res = await request(miniApp)
        .post('/limited-ip')
        .set('X-Forwarded-For', '198.51.100.42');
      expect(ip2Res.status).toBe(200);
      expect(ip2Res.body.ip).toBe('198.51.100.42');
    } finally {
      delete process.env.ENABLE_RATE_LIMIT_TEST;
    }
  });
});
