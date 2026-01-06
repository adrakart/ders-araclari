import { Response, NextFunction } from 'express';
import { RateLimiterRedis, RateLimiterRes } from 'rate-limiter-flexible';
import { redis } from '../config/database';
import config from '../config';
import logger from '../config/logger';
import { AuthenticatedRequest } from './auth';

// Rate limiters for different subscription tiers
const rateLimiters = new Map<string, RateLimiterRedis>();

// Initialize rate limiters
function initRateLimiters() {
  // Free tier: limited requests per hour
  rateLimiters.set(
    'free',
    new RateLimiterRedis({
      storeClient: redis,
      points: config.rateLimit.free,
      duration: 3600, // 1 hour
      keyPrefix: 'rl_free',
    })
  );

  // Premium tier: more requests per hour
  rateLimiters.set(
    'premium',
    new RateLimiterRedis({
      storeClient: redis,
      points: config.rateLimit.premium,
      duration: 3600,
      keyPrefix: 'rl_premium',
    })
  );

  // School tier: highest limit
  rateLimiters.set(
    'school',
    new RateLimiterRedis({
      storeClient: redis,
      points: config.rateLimit.school,
      duration: 3600,
      keyPrefix: 'rl_school',
    })
  );

  // General API rate limit (for all requests)
  rateLimiters.set(
    'general',
    new RateLimiterRedis({
      storeClient: redis,
      points: 1000,
      duration: 60, // 1000 requests per minute
      keyPrefix: 'rl_general',
    })
  );

  logger.info('Rate limiters initialized');
}

// Initialize on module load
initRateLimiters();

// General rate limiting middleware
export async function generalRateLimit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const limiter = rateLimiters.get('general');
  if (!limiter) {
    next();
    return;
  }

  const key = req.user?.userId || req.ip || 'anonymous';

  try {
    await limiter.consume(key);
    next();
  } catch (rejRes) {
    const rateLimiterRes = rejRes as RateLimiterRes;
    res.set({
      'Retry-After': Math.ceil(rateLimiterRes.msBeforeNext / 1000),
      'X-RateLimit-Limit': '1000',
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': new Date(Date.now() + rateLimiterRes.msBeforeNext).toISOString(),
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(rateLimiterRes.msBeforeNext / 1000),
      },
    });
  }
}

// Content generation rate limiting (subscription-based)
export async function generationRateLimit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
    });
    return;
  }

  const tier = req.user.subscriptionTier;
  const limiter = rateLimiters.get(tier);

  if (!limiter) {
    logger.warn(`No rate limiter found for tier: ${tier}`);
    next();
    return;
  }

  try {
    const result = await limiter.consume(req.user.userId);

    // Add rate limit headers
    const limit = config.rateLimit[tier as keyof typeof config.rateLimit] || 5;
    res.set({
      'X-RateLimit-Limit': limit.toString(),
      'X-RateLimit-Remaining': result.remainingPoints.toString(),
      'X-RateLimit-Reset': new Date(Date.now() + result.msBeforeNext).toISOString(),
    });

    next();
  } catch (rejRes) {
    const rateLimiterRes = rejRes as RateLimiterRes;
    const limit = config.rateLimit[tier as keyof typeof config.rateLimit] || 5;

    res.set({
      'Retry-After': Math.ceil(rateLimiterRes.msBeforeNext / 1000),
      'X-RateLimit-Limit': limit.toString(),
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': new Date(Date.now() + rateLimiterRes.msBeforeNext).toISOString(),
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'GENERATION_LIMIT_EXCEEDED',
        message: `You have exceeded your ${tier} tier generation limit. Please try again later or upgrade your subscription.`,
        details: {
          currentTier: tier,
          retryAfter: Math.ceil(rateLimiterRes.msBeforeNext / 1000),
          upgradeUrl: '/pricing',
        },
      },
    });
  }
}

// Check remaining rate limit without consuming
export async function getRateLimitStatus(
  userId: string,
  tier: string
): Promise<{ remaining: number; resetAt: Date; limit: number } | null> {
  const limiter = rateLimiters.get(tier);
  if (!limiter) return null;

  try {
    const result = await limiter.get(userId);
    const limit = config.rateLimit[tier as keyof typeof config.rateLimit] || 5;

    if (result) {
      return {
        remaining: result.remainingPoints,
        resetAt: new Date(Date.now() + result.msBeforeNext),
        limit,
      };
    }

    return {
      remaining: limit,
      resetAt: new Date(Date.now() + 3600000),
      limit,
    };
  } catch (error) {
    logger.error('Error getting rate limit status:', error);
    return null;
  }
}
