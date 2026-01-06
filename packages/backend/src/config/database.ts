import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import config from './index';
import logger from './logger';

// Prisma Client (PostgreSQL)
export const prisma = new PrismaClient({
  log: config.env === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

// Redis Client
export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redis.on('connect', () => {
  logger.info('Redis connected successfully');
});

redis.on('error', (err) => {
  logger.error('Redis connection error:', err);
});

// MongoDB Connection
export async function connectMongoDB(): Promise<void> {
  try {
    await mongoose.connect(config.mongodbUri);
    logger.info('MongoDB connected successfully');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    throw error;
  }
}

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  logger.error('MongoDB error:', err);
});

// Database initialization
export async function initializeDatabase(): Promise<void> {
  try {
    // Test Prisma connection
    await prisma.$connect();
    logger.info('PostgreSQL connected successfully');

    // Connect MongoDB
    if (config.mongodbUri) {
      await connectMongoDB();
    }

    logger.info('All database connections established');
  } catch (error) {
    logger.error('Database initialization failed:', error);
    throw error;
  }
}

// Graceful shutdown
export async function closeDatabaseConnections(): Promise<void> {
  await prisma.$disconnect();
  await mongoose.disconnect();
  redis.disconnect();
  logger.info('All database connections closed');
}
