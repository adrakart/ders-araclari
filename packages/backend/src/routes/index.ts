import { Router } from 'express';
import authRoutes from './auth';
import curriculumRoutes from './curriculum';
import generationRoutes from './generation';
import userRoutes from './user';
import adminRoutes from './admin';
import fileRoutes from './file';

const router = Router();

// API routes
router.use('/auth', authRoutes);
router.use('/curriculum', curriculumRoutes);
router.use('/generate', generationRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/files', fileRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
    },
  });
});

export default router;
