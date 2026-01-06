import mongoose, { Schema, Document } from 'mongoose';

// Quiz Question Schema
const QuizQuestionSchema = new Schema({
  questionText: { type: String, required: true },
  options: [String],
  correctAnswer: { type: String, required: true },
  explanation: String,
  bloomLevel: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  learningOutcomeCode: String,
  points: Number,
});

// Quiz Content Schema
const QuizContentSchema = new Schema({
  questions: [QuizQuestionSchema],
  metadata: {
    totalQuestions: Number,
    estimatedTimeMinutes: Number,
    learningOutcomes: [String],
    difficultyDistribution: {
      easy: Number,
      medium: Number,
      hard: Number,
    },
  },
});

// Lesson Phase Schema
const LessonPhaseSchema = new Schema({
  name: { type: String, required: true },
  duration: Number,
  activities: [String],
  teacherActions: [String],
  studentActions: [String],
  materials: [String],
});

// Lesson Plan Content Schema
const LessonPlanContentSchema = new Schema({
  title: String,
  subject: String,
  gradeLevel: String,
  duration: Number,
  objectives: [String],
  materials: [String],
  phases: [LessonPhaseSchema],
  assessment: String,
  differentiation: {
    struggling: [String],
    advanced: [String],
    visualLearners: [String],
    auditoryLearners: [String],
    kinestheticLearners: [String],
  },
  extensions: [String],
  homework: String,
});

// Slide Schema
const SlideSchema = new Schema({
  title: String,
  content: [String],
  imagePrompt: String,
  imageUrl: String,
  layout: { type: String, enum: ['title', 'content', 'two_column', 'image', 'quiz'] },
});

// Presentation Content Schema
const PresentationContentSchema = new Schema({
  title: String,
  slides: [SlideSchema],
  speakerNotes: [String],
});

// Worksheet Section Schema
const WorksheetSectionSchema = new Schema({
  title: String,
  type: { type: String, enum: ['questions', 'fill_blank', 'matching', 'drawing', 'writing'] },
  items: [String],
});

// Worksheet Content Schema
const WorksheetContentSchema = new Schema({
  title: String,
  instructions: String,
  sections: [WorksheetSectionSchema],
  answerKey: [String],
});

// Rubric Level Schema
const RubricLevelSchema = new Schema({
  score: Number,
  label: String,
  description: String,
});

// Rubric Criterion Schema
const RubricCriterionSchema = new Schema({
  name: { type: String, required: true },
  weight: Number,
  levels: [RubricLevelSchema],
});

// Rubric Content Schema
const RubricContentSchema = new Schema({
  title: String,
  criteria: [RubricCriterionSchema],
  totalPoints: Number,
});

// Content Section Schema (for generic content)
const ContentSectionSchema = new Schema({
  heading: String,
  content: String,
  items: [String],
});

// Generic Content Schema
const GenericContentSchema = new Schema({
  title: String,
  sections: [ContentSectionSchema],
  metadata: Schema.Types.Mixed,
});

// File Exports Schema
const FileExportsSchema = new Schema({
  pdfUrl: String,
  docxUrl: String,
  pptxUrl: String,
  csvUrl: String,
  jsonUrl: String,
});

// Main Generated Content Interface
export interface IGeneratedContent extends Document {
  userId: string;
  generationId: string;
  title: string;
  outputFormat: string;
  content: any;
  fileExports: {
    pdfUrl?: string;
    docxUrl?: string;
    pptxUrl?: string;
    csvUrl?: string;
    jsonUrl?: string;
  };
  isPublic: boolean;
  tags: string[];
  likesCount: number;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// Main Schema
const GeneratedContentSchema = new Schema<IGeneratedContent>(
  {
    userId: { type: String, required: true, index: true },
    generationId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    outputFormat: { type: String, required: true, index: true },
    content: { type: Schema.Types.Mixed, required: true },
    fileExports: FileExportsSchema,
    isPublic: { type: Boolean, default: false },
    tags: { type: [String], default: [], index: true },
    likesCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'generated_contents',
  }
);

// Indexes
GeneratedContentSchema.index({ userId: 1, createdAt: -1 });
GeneratedContentSchema.index({ isPublic: 1, likesCount: -1 });
GeneratedContentSchema.index({ tags: 1 });

// Text search index
GeneratedContentSchema.index(
  { title: 'text', tags: 'text' },
  { weights: { title: 10, tags: 5 } }
);

export const GeneratedContent = mongoose.model<IGeneratedContent>(
  'GeneratedContent',
  GeneratedContentSchema
);
