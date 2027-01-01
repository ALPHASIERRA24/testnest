import { Router } from 'express';
import { signUploadSchema } from '@testnest/shared';
import { isCloudinaryConfigured, signCloudinaryUpload } from '../../lib/cloudinary.js';
import { requireAuth, requireVerifiedEmail } from '../../middleware/auth.js';
import { blockDemoUsers } from '../../middleware/demo.js';
import { writeRateLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';

export const uploadsRouter = Router();

uploadsRouter.get('/status', requireAuth, (_req, res) => {
  res.status(200).json({ configured: isCloudinaryConfigured() });
});

uploadsRouter.post(
  '/sign',
  requireAuth,
  blockDemoUsers,
  requireVerifiedEmail,
  writeRateLimiter,
  validateBody(signUploadSchema),
  (req, res, next) => {
    try {
      const { resourceType } = req.body as { resourceType: 'image' | 'video' };
      const payload = signCloudinaryUpload(req.authUser!.id, resourceType);
      res.status(200).json(payload);
    } catch (err) {
      next(err);
    }
  },
);
