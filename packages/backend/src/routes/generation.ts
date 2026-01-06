import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { generationRateLimit } from '../middleware/rateLimit';
import * as generationController from '../controllers/generationController';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Generate content
router.post('/content', generationRateLimit, generationController.createGeneration);

// Get generation status
router.get('/:id/status', generationController.getGenerationStatus);

// Get generation result
router.get('/:id/result', generationController.getGenerationResult);

// Regenerate content
router.post('/:id/regenerate', generationRateLimit, generationController.regenerateContent);

// Get generation history
router.get('/history', generationController.getGenerationHistory);

// Get usage statistics
router.get('/stats', generationController.getUsageStats);

// Delete generation
router.delete('/:id', generationController.deleteGeneration);

export default router;
