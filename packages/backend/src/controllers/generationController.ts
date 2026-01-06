import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { aiRouter } from '../services/ai/AIProviderRouter';
import { PromptTemplates } from '../services/ai/PromptTemplates';
import { GeneratedContent } from '../models/mongoose/GeneratedContent';
import logger from '../config/logger';

// Validation schemas
const outputFormats = [
  'quiz_mcq', 'quiz_open_ended', 'quiz_true_false', 'quiz_matching', 'quiz_fill_blank',
  'performance_task', 'lesson_plan_5e', 'lesson_plan_stem', 'lesson_plan_differentiated',
  'lesson_plan_flipped', 'lesson_plan_pbl', 'presentation_basic', 'presentation_interactive',
  'presentation_story', 'infographic', 'poster', 'flashcards', 'worksheet_classic',
  'worksheet_gamified', 'worksheet_collaborative', 'worksheet_lab', 'rubric_analytic',
  'rubric_holistic', 'self_assessment', 'peer_assessment', 'summary_sheet', 'mind_map',
  'review_activities', 'special_education', 'gifted_enrichment', 'language_support',
  'h5p_interactive', 'kahoot_export', 'google_forms'
] as const;

const generateSchema = z.object({
  inputType: z.enum(['text', 'file', 'url', 'voice']),
  inputData: z.string().min(1, 'Input data is required'),
  inputFileId: z.string().optional(),
  outputFormat: z.enum(outputFormats),
  learningOutcomes: z.array(z.string()).min(1, 'At least one learning outcome is required').max(10),
  parameters: z.object({
    language: z.enum(['tr', 'en', 'de', 'fr', 'es', 'ar']).default('tr'),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
    numQuestions: z.number().min(1).max(100).optional(),
    numSlides: z.number().min(1).max(50).optional(),
    durationMinutes: z.number().min(5).max(180).optional(),
    gradeLevel: z.string().optional(),
    includeSDG: z.array(z.number().min(1).max(17)).optional(),
    century21Skills: z.array(z.string()).optional(),
    maarifValues: z.array(z.string()).optional(),
    includeAnswerKey: z.boolean().default(true),
    includeExplanations: z.boolean().default(true),
  }).default({}),
});

// Create new content generation
export const createGeneration = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = generateSchema.parse(req.body);
  const userId = req.user!.userId;

  // Create generation record
  const generation = await prisma.contentGeneration.create({
    data: {
      userId,
      inputType: data.inputType,
      inputContent: data.inputData,
      inputFileUrl: data.inputFileId,
      selectedOutcomes: data.learningOutcomes,
      outputFormat: data.outputFormat,
      outputLanguage: data.parameters.language,
      additionalParameters: data.parameters,
      status: 'pending',
    },
  });

  // Log usage
  await prisma.usageLog.create({
    data: {
      userId,
      action: 'content_generation',
      metadata: {
        generationId: generation.id,
        outputFormat: data.outputFormat,
      },
    },
  });

  // Start async generation process
  processGeneration(generation.id, data, userId).catch((error) => {
    logger.error(`Generation ${generation.id} failed:`, error);
  });

  res.status(202).json({
    success: true,
    data: {
      generationId: generation.id,
      status: 'processing',
      message: 'Content generation started. Check status endpoint for updates.',
    },
  });
});

// Process generation (async)
async function processGeneration(
  generationId: string,
  data: z.infer<typeof generateSchema>,
  userId: string
): Promise<void> {
  const startTime = Date.now();

  try {
    // Update status to processing
    await prisma.contentGeneration.update({
      where: { id: generationId },
      data: { status: 'processing' },
    });

    // Get learning outcomes text
    const outcomes = await prisma.learningOutcome.findMany({
      where: { id: { in: data.learningOutcomes } },
      select: { code: true, outcomeText: true, subject: true },
    });

    if (outcomes.length === 0) {
      throw new ValidationError('No valid learning outcomes found');
    }

    const outcomesText = outcomes.map((o) => `${o.code}: ${o.outcomeText}`);
    const subject = outcomes[0]?.subject || 'General';

    // Get appropriate prompt
    const { prompt, systemPrompt } = PromptTemplates.getPromptForFormat(
      data.outputFormat,
      {
        language: data.parameters.language,
        subject,
        topic: data.inputData,
        outcomes: outcomesText,
        numQuestions: data.parameters.numQuestions || 10,
        numSlides: data.parameters.numSlides || 10,
        durationMinutes: data.parameters.durationMinutes || 45,
        gradeLevel: data.parameters.gradeLevel || '',
        difficulty: data.parameters.difficulty || 'medium',
        includeExplanations: data.parameters.includeExplanations,
        criteria: outcomesText, // for rubrics
        task: data.inputData,
      }
    );

    // Generate content using AI
    const aiResult = await aiRouter.generate(prompt, {
      systemPrompt,
      maxTokens: 4000,
      temperature: 0.7,
    });

    // Parse AI response (expecting JSON)
    let content: any;
    try {
      // Extract JSON from response (handle markdown code blocks)
      let jsonStr = aiResult.content;
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }
      content = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      logger.warn(`Failed to parse AI response as JSON for generation ${generationId}`);
      // Wrap raw content
      content = {
        rawContent: aiResult.content,
        parseError: true,
      };
    }

    // Store generated content in MongoDB
    const generatedContent = await GeneratedContent.create({
      userId,
      generationId,
      title: content.title || `${data.outputFormat} - ${new Date().toLocaleDateString()}`,
      outputFormat: data.outputFormat,
      content,
      isPublic: false,
      tags: [subject, data.outputFormat, ...(outcomes.map(o => o.code))],
    });

    // Update generation record
    const processingTime = Date.now() - startTime;
    await prisma.contentGeneration.update({
      where: { id: generationId },
      data: {
        status: 'completed',
        aiProviderUsed: aiResult.provider,
        aiModelVersion: aiResult.model,
        tokensUsed: aiResult.tokensUsed,
        processingTimeMs: processingTime,
        outputContentId: generatedContent._id.toString(),
        completedAt: new Date(),
      },
    });

    logger.info(`Generation ${generationId} completed in ${processingTime}ms using ${aiResult.provider}`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Generation ${generationId} failed:`, error);

    await prisma.contentGeneration.update({
      where: { id: generationId },
      data: {
        status: 'failed',
        errorMessage,
        completedAt: new Date(),
      },
    });
  }
}

// Get generation status
export const getGenerationStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const generation = await prisma.contentGeneration.findFirst({
    where: {
      id,
      userId: req.user!.userId,
    },
    select: {
      id: true,
      status: true,
      outputFormat: true,
      outputContentId: true,
      errorMessage: true,
      processingTimeMs: true,
      createdAt: true,
      completedAt: true,
    },
  });

  if (!generation) {
    throw new NotFoundError('Generation', id);
  }

  res.json({
    success: true,
    data: generation,
  });
});

// Get generation result
export const getGenerationResult = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const generation = await prisma.contentGeneration.findFirst({
    where: {
      id,
      userId: req.user!.userId,
    },
  });

  if (!generation) {
    throw new NotFoundError('Generation', id);
  }

  if (generation.status !== 'completed') {
    res.status(202).json({
      success: true,
      data: {
        status: generation.status,
        message: generation.status === 'processing'
          ? 'Content is still being generated'
          : generation.errorMessage || 'Generation failed',
      },
    });
    return;
  }

  // Get content from MongoDB
  const content = await GeneratedContent.findById(generation.outputContentId);

  if (!content) {
    throw new NotFoundError('Generated content');
  }

  res.json({
    success: true,
    data: {
      generation: {
        id: generation.id,
        status: generation.status,
        outputFormat: generation.outputFormat,
        aiProvider: generation.aiProviderUsed,
        tokensUsed: generation.tokensUsed,
        processingTimeMs: generation.processingTimeMs,
        createdAt: generation.createdAt,
        completedAt: generation.completedAt,
      },
      content: {
        id: content._id,
        title: content.title,
        outputFormat: content.outputFormat,
        content: content.content,
        fileExports: content.fileExports,
        tags: content.tags,
        createdAt: content.createdAt,
      },
    },
  });
});

// Get user's generation history
export const getGenerationHistory = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const querySchema = z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(50).default(10),
    status: z.enum(['pending', 'processing', 'completed', 'failed']).optional(),
    format: z.string().optional(),
  });

  const { page, limit, status, format } = querySchema.parse(req.query);
  const skip = (page - 1) * limit;

  const where: any = { userId: req.user!.userId };
  if (status) where.status = status;
  if (format) where.outputFormat = format;

  const [generations, total] = await Promise.all([
    prisma.contentGeneration.findMany({
      where,
      select: {
        id: true,
        inputType: true,
        outputFormat: true,
        outputLanguage: true,
        status: true,
        aiProviderUsed: true,
        tokensUsed: true,
        processingTimeMs: true,
        outputContentId: true,
        createdAt: true,
        completedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    }),
    prisma.contentGeneration.count({ where }),
  ]);

  res.json({
    success: true,
    data: generations,
    meta: {
      page,
      perPage: limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// Regenerate content
export const regenerateContent = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const original = await prisma.contentGeneration.findFirst({
    where: {
      id,
      userId: req.user!.userId,
    },
  });

  if (!original) {
    throw new NotFoundError('Generation', id);
  }

  // Create new generation with same parameters
  const generation = await prisma.contentGeneration.create({
    data: {
      userId: req.user!.userId,
      inputType: original.inputType,
      inputContent: original.inputContent,
      inputFileUrl: original.inputFileUrl,
      selectedOutcomes: original.selectedOutcomes,
      outputFormat: original.outputFormat,
      outputLanguage: original.outputLanguage,
      additionalParameters: original.additionalParameters,
      status: 'pending',
    },
  });

  // Log usage
  await prisma.usageLog.create({
    data: {
      userId: req.user!.userId,
      action: 'content_generation',
      metadata: {
        generationId: generation.id,
        outputFormat: original.outputFormat,
        isRegeneration: true,
        originalId: id,
      },
    },
  });

  // Start async generation
  const params = original.additionalParameters as any;
  processGeneration(generation.id, {
    inputType: original.inputType as any,
    inputData: original.inputContent || '',
    outputFormat: original.outputFormat as any,
    learningOutcomes: original.selectedOutcomes,
    parameters: {
      language: (original.outputLanguage || 'tr') as any,
      ...params,
    },
  }, req.user!.userId).catch((error) => {
    logger.error(`Regeneration ${generation.id} failed:`, error);
  });

  res.status(202).json({
    success: true,
    data: {
      generationId: generation.id,
      status: 'processing',
    },
  });
});

// Get user's usage statistics
export const getUsageStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.userId;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalGenerations, thisMonthGenerations, byFormat, recentGenerations] = await Promise.all([
    prisma.contentGeneration.count({
      where: { userId, status: 'completed' },
    }),
    prisma.contentGeneration.count({
      where: {
        userId,
        status: 'completed',
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.contentGeneration.groupBy({
      by: ['outputFormat'],
      where: { userId, status: 'completed' },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5,
    }),
    prisma.contentGeneration.findFirst({
      where: { userId, status: 'completed' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    }),
  ]);

  const tokensThisMonth = await prisma.contentGeneration.aggregate({
    where: {
      userId,
      status: 'completed',
      createdAt: { gte: startOfMonth },
    },
    _sum: { tokensUsed: true },
  });

  res.json({
    success: true,
    data: {
      totalGenerations,
      generationsThisMonth: thisMonthGenerations,
      tokensUsedThisMonth: tokensThisMonth._sum.tokensUsed || 0,
      favoriteFormats: byFormat.map((f) => ({
        format: f.outputFormat,
        count: f._count.id,
      })),
      lastGenerationAt: recentGenerations?.createdAt || null,
    },
  });
});

// Delete a generation
export const deleteGeneration = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const generation = await prisma.contentGeneration.findFirst({
    where: {
      id,
      userId: req.user!.userId,
    },
  });

  if (!generation) {
    throw new NotFoundError('Generation', id);
  }

  // Delete from MongoDB if exists
  if (generation.outputContentId) {
    await GeneratedContent.findByIdAndDelete(generation.outputContentId);
  }

  // Delete from PostgreSQL
  await prisma.contentGeneration.delete({
    where: { id },
  });

  res.json({
    success: true,
    data: { message: 'Generation deleted successfully' },
  });
});
