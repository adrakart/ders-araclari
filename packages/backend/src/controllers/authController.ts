import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { prisma } from '../config/database';
import config from '../config';
import logger from '../config/logger';
import { asyncHandler, AppError, ConflictError, NotFoundError, UnauthorizedError } from '../middleware/errorHandler';
import { AuthenticatedRequest, JWTPayload } from '../middleware/auth';

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  preferredLanguage: z.enum(['tr', 'en', 'de', 'fr', 'es', 'ar']).optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Generate JWT tokens
function generateTokens(payload: JWTPayload): { accessToken: string; refreshToken: string } {
  const accessToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

  const refreshToken = jwt.sign({ userId: payload.userId }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

  return { accessToken, refreshToken };
}

// Calculate token expiry
function getTokenExpiry(expiresIn: string): Date {
  const match = expiresIn.match(/^(\d+)([dhms])$/);
  if (!match) return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // Default 7 days

  const [, value, unit] = match;
  const ms = {
    d: parseInt(value) * 24 * 60 * 60 * 1000,
    h: parseInt(value) * 60 * 60 * 1000,
    m: parseInt(value) * 60 * 1000,
    s: parseInt(value) * 1000,
  }[unit] || 7 * 24 * 60 * 60 * 1000;

  return new Date(Date.now() + ms);
}

// Register new user
export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  });

  if (existingUser) {
    throw new ConflictError('A user with this email already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(data.password, config.bcryptSaltRounds);

  // Create user
  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      passwordHash,
      fullName: data.fullName,
      preferredLanguage: data.preferredLanguage || 'tr',
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      subscriptionTier: true,
      preferredLanguage: true,
      createdAt: true,
    },
  });

  // Generate tokens
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    subscriptionTier: user.subscriptionTier,
  };

  const tokens = generateTokens(payload);

  // Save refresh token
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: user.id,
      expiresAt: getTokenExpiry(config.jwt.refreshExpiresIn),
    },
  });

  logger.info(`New user registered: ${user.email}`);

  res.status(201).json({
    success: true,
    data: {
      user,
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: config.jwt.expiresIn,
      },
    },
  });
});

// Login user
export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

  // Find user
  const user = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  });

  if (!user || !user.passwordHash) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Your account has been deactivated');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(data.password, user.passwordHash);

  if (!isValidPassword) {
    throw new UnauthorizedError('Invalid email or password');
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // Generate tokens
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    subscriptionTier: user.subscriptionTier,
  };

  const tokens = generateTokens(payload);

  // Save refresh token
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: user.id,
      expiresAt: getTokenExpiry(config.jwt.refreshExpiresIn),
    },
  });

  logger.info(`User logged in: ${user.email}`);

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        subscriptionTier: user.subscriptionTier,
        preferredLanguage: user.preferredLanguage,
      },
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: config.jwt.expiresIn,
      },
    },
  });
});

// Logout user
export const logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const refreshToken = req.body.refreshToken;

  if (refreshToken) {
    // Revoke refresh token
    await prisma.refreshToken.updateMany({
      where: {
        token: refreshToken,
        userId: req.user!.userId,
      },
      data: { revokedAt: new Date() },
    });
  }

  res.json({
    success: true,
    data: { message: 'Successfully logged out' },
  });
});

// Refresh tokens
export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw new UnauthorizedError('Refresh token is required');
  }

  // Verify refresh token
  let decoded: { userId: string };
  try {
    decoded = jwt.verify(token, config.jwt.refreshSecret) as { userId: string };
  } catch {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Check if token exists and is not revoked
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token },
  });

  if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token is invalid or expired');
  }

  // Get user
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError('User not found or inactive');
  }

  // Revoke old refresh token
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { revokedAt: new Date() },
  });

  // Generate new tokens
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    subscriptionTier: user.subscriptionTier,
  };

  const tokens = generateTokens(payload);

  // Save new refresh token
  await prisma.refreshToken.create({
    data: {
      token: tokens.refreshToken,
      userId: user.id,
      expiresAt: getTokenExpiry(config.jwt.refreshExpiresIn),
    },
  });

  res.json({
    success: true,
    data: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: config.jwt.expiresIn,
    },
  });
});

// Get current user
export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      subscriptionTier: true,
      subscriptionExpiresAt: true,
      preferredLanguage: true,
      uiPreferences: true,
      createdAt: true,
      lastLoginAt: true,
      isEmailVerified: true,
      school: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User');
  }

  res.json({
    success: true,
    data: user,
  });
});

// Update current user
export const updateMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const updateSchema = z.object({
    fullName: z.string().min(2).optional(),
    preferredLanguage: z.enum(['tr', 'en', 'de', 'fr', 'es', 'ar']).optional(),
    uiPreferences: z.object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      defaultOutputFormats: z.array(z.string()).optional(),
      defaultGradeLevel: z.string().optional(),
      defaultSubject: z.string().optional(),
    }).optional(),
  });

  const data = updateSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data,
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      subscriptionTier: true,
      preferredLanguage: true,
      uiPreferences: true,
    },
  });

  res.json({
    success: true,
    data: user,
  });
});

// Delete current user (KVKK compliance)
export const deleteMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.userId;

  // Soft delete - deactivate user
  await prisma.user.update({
    where: { id: userId },
    data: {
      isActive: false,
      email: `deleted_${Date.now()}_${userId}@deleted.local`,
      passwordHash: null,
      fullName: 'Deleted User',
    },
  });

  // Revoke all refresh tokens
  await prisma.refreshToken.updateMany({
    where: { userId },
    data: { revokedAt: new Date() },
  });

  logger.info(`User deleted their account: ${userId}`);

  res.json({
    success: true,
    data: { message: 'Your account has been deleted successfully' },
  });
});

// Change password
export const changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
  });

  const { currentPassword, newPassword } = schema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
  });

  if (!user || !user.passwordHash) {
    throw new NotFoundError('User');
  }

  // Verify current password
  const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValidPassword) {
    throw new UnauthorizedError('Current password is incorrect');
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(newPassword, config.bcryptSaltRounds);

  // Update password
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newPasswordHash },
  });

  // Revoke all refresh tokens (force re-login)
  await prisma.refreshToken.updateMany({
    where: { userId: user.id },
    data: { revokedAt: new Date() },
  });

  logger.info(`User changed password: ${user.email}`);

  res.json({
    success: true,
    data: { message: 'Password changed successfully. Please log in again.' },
  });
});
