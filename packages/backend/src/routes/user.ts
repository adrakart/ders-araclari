import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getRateLimitStatus } from '../middleware/rateLimit';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get rate limit status
router.get('/rate-limit', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const status = await getRateLimitStatus(
    req.user!.userId,
    req.user!.subscriptionTier
  );

  res.json({
    success: true,
    data: status,
  });
}));

export default router;
