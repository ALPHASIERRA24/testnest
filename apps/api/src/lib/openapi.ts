import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from '@asteasolutions/zod-to-openapi';
import {
  adminResolveReportSchema,
  createCommentSchema,
  createContentReportSchema,
  createReviewSchema,
  demoLoginSchema,
  forgotPasswordSchema,
  healthResponseSchema,
  ideaUpsertSchema,
  loginSchema,
  markNotificationsReadSchema,
  onboardingSchema,
  rateReviewHelpfulSchema,
  reactionInputSchema,
  resetPasswordSchema,
  signupSchema,
  submitCheckInSchema,
  updateCommentSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '@testnest/shared';
import { z } from 'zod';

extendZodWithOpenApi(z);

const jsonErrorResponse = {
  description: 'Structured error response',
  content: {
    'application/json': {
      schema: z.object({
        error: z.object({
          code: z.string(),
          message: z.string(),
        }),
      }),
    },
  },
};

const idParamSchema = z.object({ id: z.string().min(1) });

let cachedSpec: ReturnType<OpenApiGeneratorV3['generateDocument']> | null = null;

export function getOpenApiDocument() {
  if (cachedSpec) return cachedSpec;

  const registry = new OpenAPIRegistry();

  registry.registerComponent('securitySchemes', 'cookieAuth', {
    type: 'apiKey',
    in: 'cookie',
    name: 'tn_access',
    description: '15-minute httpOnly JWT access cookie paired with tn_refresh cookie',
  });

  const authSecurity = [{ cookieAuth: [] }];

  // Health
  registry.registerPath({
    method: 'get',
    path: '/api/v1/health',
    tags: ['System'],
    summary: 'Health check and PostgreSQL connectivity probe',
    responses: {
      200: {
        description: 'Service healthy',
        content: { 'application/json': { schema: healthResponseSchema } },
      },
      503: { description: 'Database unavailable' },
    },
  });

  // Auth
  registry.registerPath({
    method: 'get',
    path: '/api/v1/auth/providers',
    tags: ['Auth'],
    summary: 'List enabled OAuth providers and Demo Mode availability',
    responses: { 200: { description: 'Provider availability flags' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/auth/me',
    tags: ['Auth'],
    summary: 'Return currently signed-in user session',
    security: authSecurity,
    responses: {
      200: { description: 'Authenticated user' },
      401: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/signup',
    tags: ['Auth'],
    summary: 'Create a new account with email + password (+6 signup credits)',
    request: {
      body: { content: { 'application/json': { schema: signupSchema } } },
    },
    responses: {
      201: { description: 'Created session and sent verification email' },
      409: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/login',
    tags: ['Auth'],
    summary: 'Sign in with email and password (sets httpOnly JWT cookies)',
    request: {
      body: { content: { 'application/json': { schema: loginSchema } } },
    },
    responses: {
      200: { description: 'Authenticated user' },
      401: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/demo-login',
    tags: ['Auth'],
    summary: '1-click sandboxed Demo login (returns 404 when DEMO_MODE != true)',
    request: {
      body: { content: { 'application/json': { schema: demoLoginSchema } } },
    },
    responses: {
      200: { description: 'Demo session created' },
      404: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/refresh',
    tags: ['Auth'],
    summary: 'Rotate 30-day refresh cookie and reissue access JWT (reuse revokes all sessions)',
    responses: {
      200: { description: 'Session rotated' },
      401: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/logout',
    tags: ['Auth'],
    summary: 'Revoke refresh token and clear session cookies',
    responses: { 200: { description: 'Logged out' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/verify-email',
    tags: ['Auth'],
    summary: 'Verify email address using emailed token',
    request: {
      body: { content: { 'application/json': { schema: verifyEmailSchema } } },
    },
    responses: { 200: { description: 'Email verified' }, 400: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/forgot-password',
    tags: ['Auth'],
    summary: 'Request password reset link',
    request: {
      body: { content: { 'application/json': { schema: forgotPasswordSchema } } },
    },
    responses: { 200: { description: 'Reset initiated if account exists' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/auth/reset-password',
    tags: ['Auth'],
    summary: 'Reset password using emailed reset token',
    request: {
      body: { content: { 'application/json': { schema: resetPasswordSchema } } },
    },
    responses: { 200: { description: 'Password reset' }, 400: jsonErrorResponse },
  });

  // Users & Onboarding
  registry.registerPath({
    method: 'put',
    path: '/api/v1/me/onboarding',
    tags: ['Users'],
    summary: 'Complete 3-step profile onboarding and compute initial matches',
    security: authSecurity,
    request: {
      body: { content: { 'application/json': { schema: onboardingSchema } } },
    },
    responses: { 200: { description: 'Onboarding saved' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'put',
    path: '/api/v1/me/profile',
    tags: ['Users'],
    summary: 'Update user profile and recalculate matching',
    security: authSecurity,
    request: {
      body: { content: { 'application/json': { schema: updateProfileSchema } } },
    },
    responses: { 200: { description: 'Profile updated' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/users/{username}',
    tags: ['Users'],
    summary: 'Fetch public profile and posted public ideas (login required)',
    security: authSecurity,
    request: { params: z.object({ username: z.string().min(1) }) },
    responses: { 200: { description: 'Public profile' }, 401: jsonErrorResponse },
  });

  // Ideas
  registry.registerPath({
    method: 'get',
    path: '/api/v1/ideas',
    tags: ['Ideas'],
    summary: 'Explore cursor-paginated LIVE/CLOSED ideas (login required)',
    security: authSecurity,
    responses: { 200: { description: 'Ideas page' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas',
    tags: ['Ideas'],
    summary: 'Create a new DRAFT startup idea (verified email required)',
    security: authSecurity,
    request: {
      body: { content: { 'application/json': { schema: ideaUpsertSchema } } },
    },
    responses: { 201: { description: 'Idea draft created' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/ideas/{id}',
    tags: ['Ideas'],
    summary: 'Read idea details (enforces Private NDA lock when PRIVATE)',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: {
      200: { description: 'Idea detail or locked preview' },
      401: jsonErrorResponse,
      403: jsonErrorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/publish',
    tags: ['Ideas'],
    summary: 'Publish draft idea LIVE and compute IdeaMatch scores',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'Idea published' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/api/v1/ideas/{id}',
    tags: ['Ideas'],
    summary: 'Permanently delete founder idea (owner or admin only)',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'Idea deleted' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/accept-terms',
    tags: ['Ideas'],
    summary: 'Accept confidentiality terms for a matched PRIVATE idea',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'Confidentiality terms accepted' }, 401: jsonErrorResponse },
  });

  // Feed & Search
  registry.registerPath({
    method: 'get',
    path: '/api/v1/feed/matched',
    tags: ['Discovery'],
    summary: 'Get matched ideas (score >= 60) plus fallback explore feed',
    security: authSecurity,
    responses: { 200: { description: 'Matched feed' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/search',
    tags: ['Discovery'],
    summary: 'PostgreSQL tsvector full-text search across ideas & people',
    security: authSecurity,
    responses: { 200: { description: 'Search results' }, 401: jsonErrorResponse },
  });

  // Feedback & Comments
  registry.registerPath({
    method: 'get',
    path: '/api/v1/ideas/{id}/feedback',
    tags: ['Feedback'],
    summary: 'Get reactions and visible structured reviews for an idea round',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'Idea feedback summary' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/reactions',
    tags: ['Feedback'],
    summary: 'Record USE / MAYBE / PASS quick reaction',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: reactionInputSchema } } },
    },
    responses: { 200: { description: 'Reaction recorded' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/reviews',
    tags: ['Feedback'],
    summary: 'Submit anti-spam gated structured review (>=45s, quality & hash check)',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: createReviewSchema } } },
    },
    responses: { 201: { description: 'Review created' }, 400: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/reviews/{id}/helpful',
    tags: ['Feedback'],
    summary: 'Founder rates a review helpful/not helpful',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: rateReviewHelpfulSchema } } },
    },
    responses: { 200: { description: 'Helpful rating saved' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/comments',
    tags: ['Feedback'],
    summary: 'Post a comment or 1-level reply with @mention notifications',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: createCommentSchema } } },
    },
    responses: { 201: { description: 'Comment posted' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/comments/{id}',
    tags: ['Feedback'],
    summary: 'Edit comment within 15-minute window',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: updateCommentSchema } } },
    },
    responses: { 200: { description: 'Comment updated' }, 401: jsonErrorResponse },
  });

  // Check-ins
  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/join',
    tags: ['Check-ins'],
    summary: 'Join a PROTOTYPE test and schedule Day 7 / Day 14 / Final check-ins',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 201: { description: 'Prototype test joined' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/me/tests',
    tags: ['Check-ins'],
    summary: 'List joined prototype tests and due/completed check-ins',
    security: authSecurity,
    responses: { 200: { description: 'My tests' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/checkins/{id}',
    tags: ['Check-ins'],
    summary: 'Complete a due prototype check-in',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: submitCheckInSchema } } },
    },
    responses: { 200: { description: 'Check-in completed' }, 401: jsonErrorResponse },
  });

  // Reports & AI
  registry.registerPath({
    method: 'get',
    path: '/api/v1/me/dashboard',
    tags: ['Reports & AI'],
    summary: 'Founder validation metrics dashboard',
    security: authSecurity,
    responses: { 200: { description: 'Founder dashboard' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/ideas/{id}/report',
    tags: ['Reports & AI'],
    summary: 'Sean Ellis 40% PMF report, pay bands, segments & retention funnel',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'Human PMF report' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/share-link',
    tags: ['Reports & AI'],
    summary: 'Create anonymized shareable report link',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 201: { description: 'Share link created' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/r/{token}',
    tags: ['Reports & AI'],
    summary: 'Public anonymized shared founder report view',
    request: { params: z.object({ token: z.string().min(1) }) },
    responses: { 200: { description: 'Shared report data' }, 404: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/ai-summary',
    tags: ['Reports & AI'],
    summary: 'Generate structured-review-only AI Feedback Summary',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 200: { description: 'AI summary generated' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/ideas/{id}/ai-report',
    tags: ['Reports & AI'],
    summary: 'Queue async Tavily + LLM market research report (3/day cap)',
    security: authSecurity,
    request: { params: idParamSchema },
    responses: { 202: { description: 'Research job queued' }, 401: jsonErrorResponse },
  });

  // Safety & Notifications
  registry.registerPath({
    method: 'post',
    path: '/api/v1/content-reports',
    tags: ['Safety'],
    summary: 'Submit abuse report on idea, review, comment, or user',
    security: authSecurity,
    request: {
      body: { content: { 'application/json': { schema: createContentReportSchema } } },
    },
    responses: { 201: { description: 'Content report recorded' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/v1/notifications',
    tags: ['Safety'],
    summary: 'Fetch notifications inbox & unread count',
    security: authSecurity,
    responses: { 200: { description: 'Notifications list' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/v1/notifications/read',
    tags: ['Safety'],
    summary: 'Mark notifications as read',
    security: authSecurity,
    request: {
      body: { content: { 'application/json': { schema: markNotificationsReadSchema } } },
    },
    responses: { 200: { description: 'Marked read' }, 401: jsonErrorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/api/v1/admin/reports/{id}',
    tags: ['Safety'],
    summary: 'Resolve flagged moderation report (admin only)',
    security: authSecurity,
    request: {
      params: idParamSchema,
      body: { content: { 'application/json': { schema: adminResolveReportSchema } } },
    },
    responses: { 200: { description: 'Report resolved' }, 403: jsonErrorResponse },
  });

  const generator = new OpenApiGeneratorV3(registry.definitions);
  cachedSpec = generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'TestNest API',
      version: '1.0.0',
      description:
        'Startup idea & prototype validation API. Write operations require verified httpOnly cookie auth (read-only in production Swagger UI).',
    },
    servers: [
      { url: '/', description: 'Current host (works both locally and behind Vercel rewrite)' },
    ],
  });

  return cachedSpec;
}
