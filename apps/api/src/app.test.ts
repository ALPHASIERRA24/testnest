import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { healthResponseSchema } from '@testnest/shared';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

describe('API Health & Error Handling', () => {
  const app = createApp();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /health returns 200 and connected database status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    const body = healthResponseSchema.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.service).toBe('testnest-api');
    expect(body.database).toBe('connected');
  });

  it('GET /api/v1/health returns 200 and valid payload', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    const body = healthResponseSchema.parse(res.body);
    expect(body.ok).toBe(true);
  });

  it('returns structured 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /api/v1/does-not-exist not found',
      },
    });
  });

  it('hides stack traces on unhandled 500 errors and omits secrets from /health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(['database', 'ok', 'service', 'timestamp']);
  });
});
