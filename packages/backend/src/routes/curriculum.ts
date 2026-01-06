import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import * as curriculumController from '../controllers/curriculumController';

const router = Router();

// Public routes (with optional auth for personalization)
router.get('/systems', optionalAuth, curriculumController.getCurriculumSystems);
router.get('/search', optionalAuth, curriculumController.searchOutcomes);
router.get('/stats', optionalAuth, curriculumController.getCurriculumStats);

// Curriculum navigation routes
router.get('/:system/subjects', optionalAuth, curriculumController.getSubjects);
router.get('/:system/:subject/grades', optionalAuth, curriculumController.getGradeLevels);
router.get('/:system/:subject/:grade/units', optionalAuth, curriculumController.getUnits);
router.get('/:system/:subject/:grade/outcomes', optionalAuth, curriculumController.getOutcomes);

// Get specific outcome
router.get('/outcome/:id', optionalAuth, curriculumController.getOutcomeById);
router.get('/outcome/code/:code', optionalAuth, curriculumController.getOutcomeByCode);

// Admin routes
router.post('/import', authenticate, authorize('admin'), curriculumController.importOutcomes);

export default router;
