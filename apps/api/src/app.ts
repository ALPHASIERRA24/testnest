import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import type { HealthResponse } from '@testnest/shared';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { testOutbox } from './lib/mailer.js';
import { getOpenApiDocument } from './lib/openapi.js';
import { prisma } from './lib/prisma.js';
import { initApiSentry } from './lib/sentry.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/routes.js';
import { adminRouter } from './modules/admin/routes.js';
import { ideaAiRouter } from './modules/ai/routes.js';
import { checkinsRouter, ideaCheckinsRouter, meTestsRouter } from './modules/checkins/routes.js';
import { commentsRouter, ideaCommentsRouter } from './modules/comments/routes.js';
import { feedRouter } from './modules/feed/routes.js';
import { ideaFeedbackRouter, reviewsRouter } from './modules/feedback/routes.js';
import { ideasRouter } from './modules/ideas/routes.js';
import { notificationsRouter } from './modules/notifications/routes.js';
import {
  dashboardRouter,
  ideaReportsRouter,
  publicShareRouter,
  shareLinksRouter,
} from './modules/reports/humanReportRoutes.js';
import { contentReportsRouter } from './modules/reports/routes.js';
import { searchRouter } from './modules/search/routes.js';
import { uploadsRouter } from './modules/uploads/routes.js';
import { meRouter, usersRouter } from './modules/users/routes.js';

export function createApp() {
  initApiSentry();
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY_HOPS);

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
  app.use(cookieParser());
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

  app.get('/api/v1/openapi.json', (_req, res) => {
    res.status(200).json(getOpenApiDocument());
  });

  app.use(
    '/docs',
    (_req: Request, res: Response, next: NextFunction) => {
      res.removeHeader('Content-Security-Policy');
      next();
    },
    swaggerUi.serve,
    swaggerUi.setup(getOpenApiDocument(), {
      customSiteTitle: 'TestNest API Docs',
      swaggerOptions: {
        supportedSubmitMethods:
          env.NODE_ENV === 'production' ? ['get'] : ['get', 'post', 'put', 'patch', 'delete'],
      },
    }),
  );

  if (env.NODE_ENV === 'test') {
    app.get('/api/v1/auth/test-outbox', (_req, res) => {
      res.status(200).json({ emails: testOutbox });
    });
  }

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/me', meRouter);
  app.use('/api/v1/me', dashboardRouter);
  app.use('/api/v1/me', meTestsRouter);
  app.use('/api/v1/uploads', uploadsRouter);
  app.use('/api/v1/ideas', ideasRouter);
  app.use('/api/v1/ideas/:id', ideaFeedbackRouter);
  app.use('/api/v1/ideas/:id', ideaCommentsRouter);
  app.use('/api/v1/ideas/:id', ideaReportsRouter);
  app.use('/api/v1/ideas/:id', ideaAiRouter);
  app.use('/api/v1/ideas/:id', ideaCheckinsRouter);
  app.use('/api/v1/reviews', reviewsRouter);
  app.use('/api/v1/checkins', checkinsRouter);
  app.use('/api/v1/comments', commentsRouter);
  app.use('/api/v1/share-links', shareLinksRouter);
  app.use('/api/v1/r', publicShareRouter);
  app.use('/api/v1/content-reports', contentReportsRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/feed', feedRouter);
  app.use('/api/v1/search', searchRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
