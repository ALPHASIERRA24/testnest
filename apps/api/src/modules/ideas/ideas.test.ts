import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { createCloudinarySignature } from '../../lib/cloudinary.js';
import { testOutbox } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';

describe('Ideas, Uploads & Search (/api/v1/ideas, /uploads, /search)', () => {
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

  async function createVerifiedFounder(prefix: string) {
    const email = `${prefix}-${Date.now()}@testnest.dev`;
    const username = `${prefix.replace(/[^a-z0-9_]/gi, '_')}_${Date.now()}`;
    createdEmails.push(email);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      name: 'Meera Kulkarni',
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });

    const token = new URL(testOutbox[0]!.actionUrl).searchParams.get('token')!;
    await agent.post('/api/v1/auth/verify-email').send({ token });

    await agent.put('/api/v1/me/onboarding').send({
      role: 'BOTH',
      username,
      ageGroup: 'AGE_25_34',
      city: 'Pune',
      state: 'Maharashtra',
      profession: 'SOFTWARE_IT',
      lifeStage: 'WORKING_PROFESSIONAL',
      interests: ['FINTECH', 'SAAS'],
      problems: ['SAVING_MONEY', 'PRODUCTIVITY'],
    });

    return { agent, email, username };
  }

  it('computes Cloudinary SHA-1 signatures deterministically and validates file size', async () => {
    const sig = createCloudinarySignature(
      { folder: 'testnest/ideas/u1', timestamp: 1700000000 },
      'mysecret',
    );
    expect(sig).toMatch(/^[a-f0-9]{40}$/);

    const { agent } = await createVerifiedFounder('upload_founder');
    const tooLarge = await agent.post('/api/v1/uploads/sign').send({
      resourceType: 'image',
      fileSizeBytes: 10 * 1024 * 1024, // 10 MB > 5 MB limit
    });
    expect(tooLarge.status).toBe(400);
  });

  it('blocks unverified users from posting ideas', async () => {
    const email = `unverified-idea-${Date.now()}@testnest.dev`;
    createdEmails.push(email);

    const agent = request.agent(app);
    await agent.post('/api/v1/auth/signup').send({
      name: 'Unverified Founder',
      email,
      password: 'Password123!',
      acceptedTerms: true,
    });

    const res = await agent.post('/api/v1/ideas').send({
      title: 'QuickPay Ledger',
      pitch: 'Track small business credit on UPI in two taps.',
      problem: 'Local kirana stores forget who owes money on informal credit.',
      howItWorks: 'Send a UPI reminder link with one click after every sale.',
      category: 'FINTECH',
      stage: 'JUST_AN_IDEA',
      track: 'THEORY',
      durationDays: 14,
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('supports draft -> edit -> publish -> explore -> search -> close, and keeps private ideas hidden', async () => {
    const { agent, username } = await createVerifiedFounder('idea_founder');

    // 1. Create public Theory draft with target audience, media, and custom questions
    const createPublic = await agent.post('/api/v1/ideas').send({
      title: 'RupeeRadar Budget Coach',
      pitch: 'Daily UPI spend nudges built specifically for Indian college students.',
      problem:
        'Students burn through monthly allowances in two weeks without realizing small UPI drips.',
      howItWorks:
        'Reads SMS expense alerts locally on device and sends a friendly daily budget bar.',
      category: 'FINTECH',
      stage: 'BUILDING',
      track: 'THEORY',
      durationDays: 14,
      visibility: 'PUBLIC',
      target: {
        ageGroups: ['AGE_18_24', 'AGE_25_34'],
        professions: ['STUDENT'],
        lifeStages: ['STUDENT'],
        interests: ['FINTECH'],
        problems: ['SAVING_MONEY'],
        cities: ['Pune', 'Bengaluru'],
      },
      customQuestions: [
        { text: 'How do you track spending today?', type: 'TEXT', options: [] },
        {
          text: 'Would you share SMS read permission?',
          type: 'CHOICE',
          options: ['Yes', 'Only manual', 'No'],
        },
      ],
      media: [
        {
          type: 'IMAGE',
          url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          publicId: 'testnest/sample',
          order: 0,
        },
      ],
    });
    expect(createPublic.status).toBe(201);
    const publicId = createPublic.body.idea.id as string;
    expect(createPublic.body.idea.status).toBe('DRAFT');
    expect(createPublic.body.idea.customQuestions).toHaveLength(2);
    expect(createPublic.body.idea.media).toHaveLength(1);

    // Unauthenticated users are blocked from reading drafts or ideas
    const anonDraft = await request(app).get(`/api/v1/ideas/${publicId}`);
    expect(anonDraft.status).toBe(401);

    // Edit draft
    const editRes = await agent.put(`/api/v1/ideas/${publicId}`).send({
      title: 'RupeeRadar Smart Coach',
      pitch: 'Daily UPI spend nudges built specifically for Indian college students.',
      problem:
        'Students burn through monthly allowances in two weeks without realizing small UPI drips.',
      howItWorks:
        'Reads SMS expense alerts locally on device and sends a friendly daily budget bar.',
      category: 'FINTECH',
      stage: 'PROTOTYPE_READY',
      track: 'THEORY',
      durationDays: 7,
      visibility: 'PUBLIC',
      target: {
        ageGroups: ['AGE_18_24'],
        professions: ['STUDENT'],
        lifeStages: ['STUDENT'],
        interests: ['FINTECH'],
        problems: ['SAVING_MONEY'],
        cities: ['Pune'],
      },
      customQuestions: [{ text: 'What is your biggest monthly leak?', type: 'TEXT', options: [] }],
      media: [
        {
          type: 'IMAGE',
          url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          publicId: 'testnest/sample',
          order: 0,
        },
      ],
    });
    expect(editRes.status).toBe(200);
    expect(editRes.body.idea.title).toBe('RupeeRadar Smart Coach');
    expect(editRes.body.idea.durationDays).toBe(7);

    // Publish public idea
    const publishPublic = await agent.post(`/api/v1/ideas/${publicId}/publish`);
    expect(publishPublic.status).toBe(200);
    expect(publishPublic.body.idea.status).toBe('LIVE');
    expect(publishPublic.body.idea.endsAt).toBeTruthy();

    // Create and publish a PRIVATE prototype idea
    const createPrivate = await agent.post('/api/v1/ideas').send({
      title: 'StealthCargo Quantum Route',
      pitch: 'Private B2B cold-chain routing prototype for pharma fleets.',
      problem: 'Cold-chain trucks lose 18% medicine potency due to unmonitored highway delays.',
      howItWorks: 'IoT temperature sensors stream live alerts and reroute drivers to nearest hubs.',
      category: 'LOGISTICS',
      stage: 'PROTOTYPE_READY',
      track: 'PROTOTYPE',
      durationDays: 30,
      prototypeType: 'WEBSITE',
      prototypeUrl: 'https://example.com/stealthcargo',
      visibility: 'PRIVATE',
      target: {
        professions: ['HEALTHCARE'],
        lifeStages: ['RETIRED'],
      },
    });
    expect(createPrivate.status).toBe(201);
    const privateId = createPrivate.body.idea.id as string;
    await agent.post(`/api/v1/ideas/${privateId}/publish`);

    // Unauthenticated callers cannot browse explore or search
    const anonExplore = await request(app).get('/api/v1/ideas?category=FINTECH&sort=newest');
    expect(anonExplore.status).toBe(401);

    const anonSearch = await request(app).get('/api/v1/search?q=RupeeRad');
    expect(anonSearch.status).toBe(401);

    // Authenticated explore includes RupeeRadar, excludes StealthCargo
    const exploreRes = await agent.get('/api/v1/ideas?category=FINTECH&sort=newest');
    expect(exploreRes.status).toBe(200);
    const exploreIds = (exploreRes.body.items as Array<{ id: string }>).map((i) => i.id);
    expect(exploreIds).toContain(publicId);
    expect(exploreIds).not.toContain(privateId);

    // Non-matched authenticated viewer cannot view private idea
    testOutbox.length = 0;
    const { agent: viewerAgent } = await createVerifiedFounder('viewer');
    const unmatchedPrivate = await viewerAgent.get(`/api/v1/ideas/${privateId}`);
    expect(unmatchedPrivate.status).toBe(403);
    expect(unmatchedPrivate.body.error.code).toBe('PRIVATE_IDEA');

    // Full-text search finds RupeeRadar (including prefix match) & founder, excludes StealthCargo
    const searchPublic = await agent.get('/api/v1/search?q=RupeeRad');
    expect(searchPublic.status).toBe(200);
    expect((searchPublic.body.ideas as Array<{ id: string }>).some((i) => i.id === publicId)).toBe(
      true,
    );

    const searchPrivate = await agent.get('/api/v1/search?q=StealthCargo');
    expect(searchPrivate.status).toBe(200);
    expect(searchPrivate.body.ideas).toHaveLength(0);

    const searchPeople = await agent.get(`/api/v1/search?q=${username}&type=people`);
    expect(searchPeople.status).toBe(200);
    expect(
      (searchPeople.body.people as Array<{ username: string }>).some(
        (p) => p.username === username,
      ),
    ).toBe(true);

    // Close public idea
    const closeRes = await agent.post(`/api/v1/ideas/${publicId}/close`);
    expect(closeRes.status).toBe(200);
    expect(closeRes.body.idea.status).toBe('CLOSED');

    // Non-owner cannot delete founder's idea
    const forbiddenDel = await viewerAgent.delete(`/api/v1/ideas/${publicId}`);
    expect(forbiddenDel.status).toBe(403);

    // Founder can permanently delete their own idea
    const delRes = await agent.delete(`/api/v1/ideas/${publicId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deletedId).toBe(publicId);

    const afterDel = await agent.get(`/api/v1/ideas/${publicId}`);
    expect(afterDel.status).toBe(404);
  }, 60000);
});
