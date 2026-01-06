import { Router, Response } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { aiRouter } from '../services/ai/AIProviderRouter';
import { z } from 'zod';

const router = Router();

// All routes require admin authentication
router.use(authenticate);
router.use(authorize('admin'));

// Get all users (paginated)
router.get('/users', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const querySchema = z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(20),
    search: z.string().optional(),
    role: z.enum(['teacher', 'admin', 'school_admin']).optional(),
    tier: z.enum(['free', 'premium', 'school']).optional(),
  });

  const { page, limit, search, role, tier } = querySchema.parse(req.query);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { fullName: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (role) where.role = role;
  if (tier) where.subscriptionTier = tier;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        subscriptionTier: true,
        subscriptionExpiresAt: true,
        createdAt: true,
        lastLoginAt: true,
        isActive: true,
        isEmailVerified: true,
        school: {
          select: { id: true, name: true },
        },
        _count: {
          select: { generations: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    success: true,
    data: users,
    meta: {
      page,
      perPage: limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

// Update user subscription
router.put('/users/:id/subscription', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updateSchema = z.object({
    subscriptionTier: z.enum(['free', 'premium', 'school']),
    subscriptionExpiresAt: z.string().datetime().optional(),
  });

  const data = updateSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id },
    data: {
      subscriptionTier: data.subscriptionTier,
      subscriptionExpiresAt: data.subscriptionExpiresAt
        ? new Date(data.subscriptionExpiresAt)
        : null,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      subscriptionTier: true,
      subscriptionExpiresAt: true,
    },
  });

  res.json({
    success: true,
    data: user,
  });
}));

// Update user role
router.put('/users/:id/role', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updateSchema = z.object({
    role: z.enum(['teacher', 'admin', 'school_admin']),
  });

  const data = updateSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id },
    data: { role: data.role },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
    },
  });

  res.json({
    success: true,
    data: user,
  });
}));

// Deactivate user
router.post('/users/:id/deactivate', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.update({
    where: { id },
    data: { isActive: false },
    select: { id: true, email: true, isActive: true },
  });

  res.json({
    success: true,
    data: user,
  });
}));

// Activate user
router.post('/users/:id/activate', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const user = await prisma.user.update({
    where: { id },
    data: { isActive: true },
    select: { id: true, email: true, isActive: true },
  });

  res.json({
    success: true,
    data: user,
  });
}));

// Get platform analytics
router.get('/analytics', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));

  const [
    totalUsers,
    newUsersThisMonth,
    totalGenerations,
    generationsThisMonth,
    usersByTier,
    generationsByFormat,
    aiProviderUsage,
  ] = await Promise.all([
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({
      where: {
        isActive: true,
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.contentGeneration.count({ where: { status: 'completed' } }),
    prisma.contentGeneration.count({
      where: {
        status: 'completed',
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.user.groupBy({
      by: ['subscriptionTier'],
      where: { isActive: true },
      _count: { id: true },
    }),
    prisma.contentGeneration.groupBy({
      by: ['outputFormat'],
      where: { status: 'completed' },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    }),
    prisma.contentGeneration.groupBy({
      by: ['aiProviderUsed'],
      where: { status: 'completed', aiProviderUsed: { not: null } },
      _count: { id: true },
    }),
  ]);

  res.json({
    success: true,
    data: {
      users: {
        total: totalUsers,
        newThisMonth: newUsersThisMonth,
        byTier: usersByTier.map((t) => ({
          tier: t.subscriptionTier,
          count: t._count.id,
        })),
      },
      generations: {
        total: totalGenerations,
        thisMonth: generationsThisMonth,
        byFormat: generationsByFormat.map((f) => ({
          format: f.outputFormat,
          count: f._count.id,
        })),
      },
      aiProviders: {
        usage: aiProviderUsage.map((p) => ({
          provider: p.aiProviderUsed,
          count: p._count.id,
        })),
      },
    },
  });
}));

// Get AI provider health status
router.get('/ai-providers/health', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const healthStatus = await aiRouter.getHealthStatus();

  res.json({
    success: true,
    data: healthStatus,
  });
}));

// Update AI provider priority
router.put('/ai-providers/priority', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const updateSchema = z.object({
    priority: z.array(z.string()).min(1),
  });

  const { priority } = updateSchema.parse(req.body);

  await aiRouter.updatePriority(priority);

  res.json({
    success: true,
    data: {
      message: 'AI provider priority updated',
      priority,
    },
  });
}));

// Get schools list
router.get('/schools', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const schools = await prisma.school.findMany({
    select: {
      id: true,
      name: true,
      country: true,
      city: true,
      licenseSeats: true,
      licenseExpiresAt: true,
      createdAt: true,
      _count: {
        select: { users: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  res.json({
    success: true,
    data: schools,
  });
}));

// Create school
router.post('/schools', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const createSchema = z.object({
    name: z.string().min(2),
    country: z.string().optional(),
    city: z.string().optional(),
    licenseSeats: z.number().min(1).default(50),
    licenseExpiresAt: z.string().datetime().optional(),
  });

  const data = createSchema.parse(req.body);

  const school = await prisma.school.create({
    data: {
      ...data,
      licenseExpiresAt: data.licenseExpiresAt
        ? new Date(data.licenseExpiresAt)
        : undefined,
    },
  });

  res.status(201).json({
    success: true,
    data: school,
  });
}));

export default router;
