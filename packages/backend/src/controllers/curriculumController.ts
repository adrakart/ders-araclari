import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import logger from '../config/logger';

// Get all curriculum systems
export const getCurriculumSystems = asyncHandler(async (req: Request, res: Response) => {
  const systems = await prisma.learningOutcome.findMany({
    distinct: ['curriculumSystem'],
    select: { curriculumSystem: true },
  });

  const systemList = systems.map((s) => s.curriculumSystem);

  res.json({
    success: true,
    data: systemList,
  });
});

// Get subjects for a curriculum system
export const getSubjects = asyncHandler(async (req: Request, res: Response) => {
  const { system } = req.params;

  const subjects = await prisma.learningOutcome.findMany({
    where: { curriculumSystem: system },
    distinct: ['subject'],
    select: { subject: true },
    orderBy: { subject: 'asc' },
  });

  res.json({
    success: true,
    data: subjects.map((s) => s.subject),
  });
});

// Get grade levels for a subject
export const getGradeLevels = asyncHandler(async (req: Request, res: Response) => {
  const { system, subject } = req.params;

  const grades = await prisma.learningOutcome.findMany({
    where: {
      curriculumSystem: system,
      subject: subject,
    },
    distinct: ['gradeLevel'],
    select: { gradeLevel: true },
    orderBy: { gradeLevel: 'asc' },
  });

  res.json({
    success: true,
    data: grades.map((g) => g.gradeLevel),
  });
});

// Get units for a grade level
export const getUnits = asyncHandler(async (req: Request, res: Response) => {
  const { system, subject, grade } = req.params;

  const units = await prisma.learningOutcome.findMany({
    where: {
      curriculumSystem: system,
      subject: subject,
      gradeLevel: grade,
    },
    distinct: ['unit'],
    select: { unit: true },
    orderBy: { unit: 'asc' },
  });

  res.json({
    success: true,
    data: units.filter((u) => u.unit).map((u) => u.unit),
  });
});

// Get learning outcomes for a unit or grade
export const getOutcomes = asyncHandler(async (req: Request, res: Response) => {
  const { system, subject, grade } = req.params;
  const { unit } = req.query;

  const where: any = {
    curriculumSystem: system,
    subject: subject,
    gradeLevel: grade,
  };

  if (unit) {
    where.unit = unit;
  }

  const outcomes = await prisma.learningOutcome.findMany({
    where,
    select: {
      id: true,
      code: true,
      outcomeText: true,
      unit: true,
      bloomLevel: true,
      keywords: true,
      sdgTags: true,
      century21Skills: true,
      maarifValues: true,
    },
    orderBy: { code: 'asc' },
  });

  res.json({
    success: true,
    data: outcomes,
  });
});

// Search learning outcomes
export const searchOutcomes = asyncHandler(async (req: Request, res: Response) => {
  const searchSchema = z.object({
    q: z.string().min(2),
    system: z.string().optional(),
    subject: z.string().optional(),
    grade: z.string().optional(),
    language: z.string().optional(),
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().min(0).default(0),
  });

  const params = searchSchema.parse(req.query);

  // Build where clause
  const where: any = {
    OR: [
      { outcomeText: { contains: params.q, mode: 'insensitive' } },
      { code: { contains: params.q, mode: 'insensitive' } },
      { keywords: { has: params.q.toLowerCase() } },
    ],
  };

  if (params.system) where.curriculumSystem = params.system;
  if (params.subject) where.subject = params.subject;
  if (params.grade) where.gradeLevel = params.grade;
  if (params.language) where.language = params.language;

  const [outcomes, total] = await Promise.all([
    prisma.learningOutcome.findMany({
      where,
      select: {
        id: true,
        code: true,
        outcomeText: true,
        subject: true,
        gradeLevel: true,
        unit: true,
        curriculumSystem: true,
        bloomLevel: true,
        keywords: true,
      },
      orderBy: [
        { gradeLevel: 'asc' },
        { code: 'asc' },
      ],
      take: params.limit,
      skip: params.offset,
    }),
    prisma.learningOutcome.count({ where }),
  ]);

  res.json({
    success: true,
    data: outcomes,
    meta: {
      total,
      limit: params.limit,
      offset: params.offset,
      totalPages: Math.ceil(total / params.limit),
    },
  });
});

// Get single learning outcome by ID
export const getOutcomeById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const outcome = await prisma.learningOutcome.findUnique({
    where: { id },
  });

  if (!outcome) {
    throw new NotFoundError('Learning outcome', id);
  }

  // Get prerequisite outcomes
  let prerequisites: any[] = [];
  if (outcome.prerequisiteOutcomeIds.length > 0) {
    prerequisites = await prisma.learningOutcome.findMany({
      where: { id: { in: outcome.prerequisiteOutcomeIds } },
      select: {
        id: true,
        code: true,
        outcomeText: true,
      },
    });
  }

  // Get related outcomes
  let related: any[] = [];
  if (outcome.relatedOutcomeIds.length > 0) {
    related = await prisma.learningOutcome.findMany({
      where: { id: { in: outcome.relatedOutcomeIds } },
      select: {
        id: true,
        code: true,
        outcomeText: true,
      },
    });
  }

  res.json({
    success: true,
    data: {
      ...outcome,
      prerequisites,
      related,
    },
  });
});

// Get outcome by code
export const getOutcomeByCode = asyncHandler(async (req: Request, res: Response) => {
  const { code } = req.params;

  const outcome = await prisma.learningOutcome.findUnique({
    where: { code },
  });

  if (!outcome) {
    throw new NotFoundError('Learning outcome');
  }

  res.json({
    success: true,
    data: outcome,
  });
});

// Admin: Import learning outcomes (bulk)
export const importOutcomes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    outcomes: z.array(z.object({
      code: z.string(),
      gradeLevel: z.string(),
      subject: z.string(),
      unit: z.string().optional(),
      outcomeText: z.string(),
      language: z.string().default('tr'),
      curriculumSystem: z.string(),
      bloomLevel: z.string().optional(),
      keywords: z.array(z.string()).default([]),
      sdgTags: z.array(z.number()).default([]),
      century21Skills: z.array(z.string()).default([]),
      maarifValues: z.array(z.string()).default([]),
    })),
    upsert: z.boolean().default(true),
  });

  const { outcomes, upsert } = schema.parse(req.body);

  let created = 0;
  let updated = 0;
  let failed = 0;

  for (const outcome of outcomes) {
    try {
      if (upsert) {
        const existing = await prisma.learningOutcome.findUnique({
          where: { code: outcome.code },
        });

        if (existing) {
          await prisma.learningOutcome.update({
            where: { code: outcome.code },
            data: outcome,
          });
          updated++;
        } else {
          await prisma.learningOutcome.create({
            data: outcome,
          });
          created++;
        }
      } else {
        await prisma.learningOutcome.create({
          data: outcome,
        });
        created++;
      }
    } catch (error) {
      logger.warn(`Failed to import outcome ${outcome.code}:`, error);
      failed++;
    }
  }

  logger.info(`Outcomes import completed: created=${created}, updated=${updated}, failed=${failed}`);

  res.json({
    success: true,
    data: {
      created,
      updated,
      failed,
      total: outcomes.length,
    },
  });
});

// Get curriculum statistics
export const getCurriculumStats = asyncHandler(async (req: Request, res: Response) => {
  const [
    totalOutcomes,
    bySystem,
    bySubject,
    byGrade,
  ] = await Promise.all([
    prisma.learningOutcome.count(),
    prisma.learningOutcome.groupBy({
      by: ['curriculumSystem'],
      _count: { id: true },
    }),
    prisma.learningOutcome.groupBy({
      by: ['subject'],
      _count: { id: true },
    }),
    prisma.learningOutcome.groupBy({
      by: ['gradeLevel'],
      _count: { id: true },
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalOutcomes,
      bySystem: bySystem.map((s) => ({
        system: s.curriculumSystem,
        count: s._count.id,
      })),
      bySubject: bySubject.map((s) => ({
        subject: s.subject,
        count: s._count.id,
      })),
      byGrade: byGrade.map((g) => ({
        grade: g.gradeLevel,
        count: g._count.id,
      })),
    },
  });
});
