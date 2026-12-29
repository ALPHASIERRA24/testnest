import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';

describe('Users & Onboarding (/api/v1/users, /api/v1/me)', () => {
  const app = createApp();
  const createdEmails: string[] = [];

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  it('checks username availability including reserved and taken names', async () => {
    const shortRes = await request(app).get('/api/v1/users/check-username?username=ab');
    expect(shortRes.status).toBe(200);
    expect(shortRes.body.available).toBe(false);

    const reservedRes = await request(app).get('/api/v1/users/check-username?username=admin');
    expect(reservedRes.status).toBe(200);
    expect(reservedRes.body.available).toBe(false);

    const freshName = `tn_user_${Date.now()}`;
    const freshRes = await request(app).get(`/api/v1/users/check-username?username=${freshName}`);
    expect(freshRes.status).toBe(200);
    expect(freshRes.body.available).toBe(true);
  });

  it('requires auth and completes 3-step onboarding, profile edits, and public profile view', async () => {
    const unauth = await request(app).put('/api/v1/me/onboarding').send({});
    expect(unauth.status).toBe(401);

    const email1 = `onboard-1-${Date.now()}@testnest.dev`;
    const email2 = `onboard-2-${Date.now()}@testnest.dev`;
    createdEmails.push(email1, email2);

    const agent1 = request.agent(app);
    const signup1 = await agent1.post('/api/v1/auth/signup').send({
      name: 'Sneha Patil',
      email: email1,
      password: 'Password123!',
      acceptedTerms: true,
    });
    expect(signup1.status).toBe(201);
    expect(signup1.body.user.onboardingCompleted).toBe(false);

    // Invalid onboarding (0 interests) rejected with 400
    const username1 = `sneha_${Date.now()}`;
    const badOnboarding = await agent1.put('/api/v1/me/onboarding').send({
      role: 'BOTH',
      username: username1,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: [],
      problems: ['PRODUCTIVITY'],
    });
    expect(badOnboarding.status).toBe(400);

    // Valid onboarding
    const goodOnboarding = await agent1.put('/api/v1/me/onboarding').send({
      role: 'BOTH',
      username: username1,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH', 'SAAS'],
      problems: ['PRODUCTIVITY', 'SAVING_MONEY'],
      bio: 'Product engineer testing indie apps.',
      company: 'TestNest Labs',
      emailNotifications: true,
    });
    expect(goodOnboarding.status).toBe(200);
    expect(goodOnboarding.body.user.onboardingCompleted).toBe(true);
    expect(goodOnboarding.body.user.username).toBe(username1);
    expect(goodOnboarding.body.profile.city).toBe('Pune');

    // Second user cannot take username1
    const agent2 = request.agent(app);
    await agent2.post('/api/v1/auth/signup').send({
      name: 'Karan Joshi',
      email: email2,
      password: 'Password123!',
      acceptedTerms: true,
    });
    const takenRes = await agent2.put('/api/v1/me/onboarding').send({
      role: 'TESTER',
      username: username1,
      ageGroup: 'AGE_18_24',
      city: 'Mumbai',
      state: 'Maharashtra',
      profession: 'STUDENT',
      lifeStage: 'STUDENT',
      interests: ['EDTECH'],
      problems: ['LEARNING'],
    });
    expect(takenRes.status).toBe(409);
    expect(takenRes.body.error.code).toBe('USERNAME_TAKEN');

    // First user checking their own username sees available: true
    const selfCheck = await agent1.get(`/api/v1/users/check-username?username=${username1}`);
    expect(selfCheck.body.available).toBe(true);

    // Update profile settings
    const getProfile = await agent1.get('/api/v1/me/profile');
    expect(getProfile.status).toBe(200);
    expect(getProfile.body.profile.company).toBe('TestNest Labs');

    const updateProfile = await agent1.put('/api/v1/me/profile').send({
      name: 'Sneha Patil-K',
      role: 'FOUNDER',
      username: username1,
      ageGroup: 'AGE_25_34',
      city: 'Bengaluru',
      state: 'Karnataka',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH', 'AI_ML'],
      problems: ['PRODUCTIVITY'],
      bio: 'Updated bio.',
      notificationPrefs: {
        emailMatches: false,
        emailCheckins: true,
        emailReplies: true,
        emailDigest: 'DAILY',
      },
    });
    expect(updateProfile.status).toBe(200);
    expect(updateProfile.body.user.name).toBe('Sneha Patil-K');
    expect(updateProfile.body.user.role).toBe('FOUNDER');
    expect(updateProfile.body.profile.city).toBe('Bengaluru');
    expect(updateProfile.body.notificationPrefs.emailDigest).toBe('DAILY');

    // Profile requires auth and never leaks email
    const anonProfileRes = await request(app).get(`/api/v1/users/${username1}`);
    expect(anonProfileRes.status).toBe(401);

    const publicRes = await agent1.get(`/api/v1/users/${username1}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.profile.username).toBe(username1);
    expect(publicRes.body.profile.email).toBeUndefined();
    expect(publicRes.body.profile.profile.city).toBe('Bengaluru');

    const missingRes = await agent1.get('/api/v1/users/nobody_here_xyz');
    expect(missingRes.status).toBe(404);
  });
});
