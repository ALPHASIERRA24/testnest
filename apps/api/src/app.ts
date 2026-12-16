import cors from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { HealthResponse } from '@testnest/shared';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const allowedOrigins = env.WEB_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(pinoHttp({ logger }));

  const handleHealth = async (_req: Request, res: Response<HealthResponse>) => {
    let database: HealthResponse['database'] = 'disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch (err) {
      logger.error({ err }, 'Database health check failed');
    }

    const ok = database === 'connected';
    res.status(ok ? 200 : 503).json({
      ok,
      service: 'testnest-api',
      database,
      timestamp: new Date().toISOString(),
    });
  };

  app.get('/health', handleHealth);
  app.get('/api/v1/health', handleHealth);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
