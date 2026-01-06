import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, requireSubscription } from '../middleware/auth';
import { asyncHandler, ValidationError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import config from '../config';
import logger from '../config/logger';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.storage.local.uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  // Allowed file types
  const allowedMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'audio/mpeg',
    'audio/wav',
    'audio/webm',
    'audio/ogg',
    'text/plain',
    'text/csv',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not supported`));
  }
};

// Free tier: 25MB, Premium/School: 100MB
const getMaxFileSize = (tier: string): number => {
  return tier === 'free' ? 25 * 1024 * 1024 : 100 * 1024 * 1024;
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // Max 100MB (will check tier in route)
  },
});

// All routes require authentication
router.use(authenticate);

// Upload file
router.post('/upload', upload.single('file'), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new ValidationError('No file provided');
  }

  // Check file size based on subscription tier
  const maxSize = getMaxFileSize(req.user!.subscriptionTier);
  if (req.file.size > maxSize) {
    throw new ValidationError(
      `File size exceeds the ${maxSize / (1024 * 1024)}MB limit for your subscription tier`
    );
  }

  // Store file record
  const fileRecord = await prisma.fileUpload.create({
    data: {
      userId: req.user!.userId,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`,
    },
  });

  logger.info(`File uploaded: ${fileRecord.id} by user ${req.user!.userId}`);

  res.status(201).json({
    success: true,
    data: {
      id: fileRecord.id,
      filename: fileRecord.originalName,
      mimeType: fileRecord.mimeType,
      size: fileRecord.size,
      url: fileRecord.url,
    },
  });
}));

// Get user's uploaded files
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const files = await prisma.fileUpload.findMany({
    where: { userId: req.user!.userId },
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      size: true,
      url: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json({
    success: true,
    data: files,
  });
}));

// Delete file
router.delete('/:id', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const file = await prisma.fileUpload.findFirst({
    where: {
      id,
      userId: req.user!.userId,
    },
  });

  if (!file) {
    throw new ValidationError('File not found');
  }

  // Delete from database
  await prisma.fileUpload.delete({
    where: { id },
  });

  // TODO: Also delete from storage

  res.json({
    success: true,
    data: { message: 'File deleted successfully' },
  });
}));

export default router;
