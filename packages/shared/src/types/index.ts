// User Types
export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  subscriptionExpiresAt?: Date;
  schoolId?: string;
  preferredLanguage: SupportedLanguage;
  uiPreferences?: UIPreferences;
  createdAt: Date;
  lastLoginAt?: Date;
  isEmailVerified: boolean;
  isActive: boolean;
}

export type UserRole = 'teacher' | 'admin' | 'school_admin';
export type SubscriptionTier = 'free' | 'premium' | 'school';
export type SupportedLanguage = 'tr' | 'en' | 'de' | 'fr' | 'es' | 'ar';

export interface UIPreferences {
  theme: 'light' | 'dark' | 'system';
  defaultOutputFormats: OutputFormat[];
  defaultGradeLevel?: string;
  defaultSubject?: string;
}

// School Types
export interface School {
  id: string;
  name: string;
  country: string;
  city: string;
  licenseSeats: number;
  licenseExpiresAt: Date;
  adminUserId: string;
  createdAt: Date;
}

// Curriculum Types
export interface LearningOutcome {
  id: string;
  code: string;
  gradeLevel: string;
  subject: string;
  unit: string;
  outcomeText: string;
  language: SupportedLanguage;
  curriculumSystem: CurriculumSystem;
  bloomLevel: BloomLevel;
  keywords: string[];
  prerequisiteOutcomeIds: string[];
  relatedOutcomeIds: string[];
  sdgTags: number[];
  century21Skills: string[];
  maarifValues: string[];
  createdAt: Date;
}

export type CurriculumSystem = 'MEB' | 'CCSS' | 'IB' | 'Cambridge' | 'UK_NC';

export type BloomLevel =
  | 'Remember'
  | 'Understand'
  | 'Apply'
  | 'Analyze'
  | 'Evaluate'
  | 'Create';

// Content Generation Types
export interface ContentGenerationRequest {
  inputType: InputType;
  inputData: string;
  inputFileId?: string;
  outputFormat: OutputFormat;
  learningOutcomes: string[];
  parameters: GenerationParameters;
}

export type InputType = 'text' | 'file' | 'url' | 'voice';

export type OutputFormat =
  // Quiz and Assessment
  | 'quiz_mcq'
  | 'quiz_open_ended'
  | 'quiz_true_false'
  | 'quiz_matching'
  | 'quiz_fill_blank'
  | 'performance_task'
  // Lesson Plans
  | 'lesson_plan_5e'
  | 'lesson_plan_stem'
  | 'lesson_plan_differentiated'
  | 'lesson_plan_flipped'
  | 'lesson_plan_pbl'
  // Presentations
  | 'presentation_basic'
  | 'presentation_interactive'
  | 'presentation_story'
  | 'infographic'
  | 'poster'
  | 'flashcards'
  // Activities
  | 'worksheet_classic'
  | 'worksheet_gamified'
  | 'worksheet_collaborative'
  | 'worksheet_lab'
  // Assessment
  | 'rubric_analytic'
  | 'rubric_holistic'
  | 'self_assessment'
  | 'peer_assessment'
  // Review Materials
  | 'summary_sheet'
  | 'mind_map'
  | 'review_activities'
  // Special Needs
  | 'special_education'
  | 'gifted_enrichment'
  | 'language_support'
  // Interactive
  | 'h5p_interactive'
  | 'kahoot_export'
  | 'google_forms';

export interface GenerationParameters {
  language: SupportedLanguage;
  difficulty?: 'easy' | 'medium' | 'hard';
  numQuestions?: number;
  numSlides?: number;
  durationMinutes?: number;
  gradeLevel?: string;
  includeSDG?: number[];
  century21Skills?: string[];
  maarifValues?: string[];
  includeAnswerKey?: boolean;
  includeExplanations?: boolean;
}

export interface ContentGeneration {
  id: string;
  userId: string;
  inputType: InputType;
  inputContent: string;
  inputFileUrl?: string;
  selectedOutcomes: string[];
  outputFormat: OutputFormat;
  outputLanguage: SupportedLanguage;
  additionalParameters: GenerationParameters;
  aiProviderUsed: AIProvider;
  aiModelVersion: string;
  tokensUsed: number;
  processingTimeMs: number;
  status: GenerationStatus;
  errorMessage?: string;
  outputContentId?: string;
  createdAt: Date;
  completedAt?: Date;
}

export type GenerationStatus = 'pending' | 'processing' | 'completed' | 'failed';

// AI Provider Types
export type AIProvider =
  | 'claude'
  | 'gpt4'
  | 'gemini'
  | 'qwen'
  | 'deepseek'
  | 'mistral'
  | 'kimi';

export interface AIProviderHealth {
  provider: AIProvider;
  status: 'healthy' | 'degraded' | 'down';
  lastCheck: Date;
  avgResponseTimeMs: number;
  errorRatePercent: number;
  consecutiveFailures: number;
}

export interface AIProviderConfig {
  name: AIProvider;
  apiKey: string;
  baseUrl?: string;
  model: string;
  maxTokens: number;
  timeout: number;
  enabled: boolean;
  priority: number;
}

// Generated Content Types
export interface GeneratedContent {
  id: string;
  userId: string;
  generationId: string;
  title: string;
  outputFormat: OutputFormat;
  content: QuizContent | LessonPlanContent | PresentationContent | WorksheetContent | RubricContent | GenericContent;
  fileExports: FileExports;
  isPublic: boolean;
  tags: string[];
  likesCount: number;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface FileExports {
  pdfUrl?: string;
  docxUrl?: string;
  pptxUrl?: string;
  csvUrl?: string;
  jsonUrl?: string;
}

// Quiz Content Structure
export interface QuizContent {
  questions: QuizQuestion[];
  metadata: QuizMetadata;
}

export interface QuizQuestion {
  questionText: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  bloomLevel: BloomLevel;
  difficulty: 'easy' | 'medium' | 'hard';
  learningOutcomeCode: string;
  points?: number;
}

export interface QuizMetadata {
  totalQuestions: number;
  estimatedTimeMinutes: number;
  learningOutcomes: string[];
  difficultyDistribution?: {
    easy: number;
    medium: number;
    hard: number;
  };
}

// Lesson Plan Content Structure
export interface LessonPlanContent {
  title: string;
  subject: string;
  gradeLevel: string;
  duration: number;
  objectives: string[];
  materials: string[];
  phases: LessonPhase[];
  assessment: string;
  differentiation?: DifferentiationSection;
  extensions?: string[];
  homework?: string;
}

export interface LessonPhase {
  name: string;
  duration: number;
  activities: string[];
  teacherActions: string[];
  studentActions: string[];
  materials?: string[];
}

export interface DifferentiationSection {
  struggling: string[];
  advanced: string[];
  visualLearners: string[];
  auditoryLearners: string[];
  kinestheticLearners: string[];
}

// Presentation Content Structure
export interface PresentationContent {
  title: string;
  slides: Slide[];
  speakerNotes: string[];
}

export interface Slide {
  title: string;
  content: string[];
  imagePrompt?: string;
  imageUrl?: string;
  layout: 'title' | 'content' | 'two_column' | 'image' | 'quiz';
}

// Worksheet Content Structure
export interface WorksheetContent {
  title: string;
  instructions: string;
  sections: WorksheetSection[];
  answerKey?: string[];
}

export interface WorksheetSection {
  title: string;
  type: 'questions' | 'fill_blank' | 'matching' | 'drawing' | 'writing';
  items: string[];
}

// Rubric Content Structure
export interface RubricContent {
  title: string;
  criteria: RubricCriterion[];
  totalPoints: number;
}

export interface RubricCriterion {
  name: string;
  weight: number;
  levels: RubricLevel[];
}

export interface RubricLevel {
  score: number;
  label: string;
  description: string;
}

// Generic Content for other formats
export interface GenericContent {
  title: string;
  sections: ContentSection[];
  metadata?: Record<string, unknown>;
}

export interface ContentSection {
  heading: string;
  content: string;
  items?: string[];
}

// Usage and Analytics Types
export interface UsageLog {
  id: string;
  userId: string;
  action: UsageAction;
  creditsUsed: number;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export type UsageAction =
  | 'content_generation'
  | 'file_upload'
  | 'file_export'
  | 'api_call';

export interface UserUsageStats {
  totalGenerations: number;
  generationsThisMonth: number;
  tokensUsedThisMonth: number;
  creditsUsedThisMonth: number;
  remainingCredits: number;
  favoriteFormats: OutputFormat[];
  lastGenerationAt?: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ApiMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiMeta {
  page?: number;
  perPage?: number;
  total?: number;
  totalPages?: number;
}

// Auth Types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  preferredLanguage?: SupportedLanguage;
}

// Rate Limit Types
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: Date;
}

// WebSocket Event Types
export interface WSGenerationProgress {
  type: 'progress';
  generationId: string;
  percent: number;
  message: string;
}

export interface WSGenerationComplete {
  type: 'completed';
  generationId: string;
  resultUrl: string;
}

export interface WSGenerationError {
  type: 'error';
  generationId: string;
  message: string;
}

export type WSMessage = WSGenerationProgress | WSGenerationComplete | WSGenerationError;

// 21st Century Skills
export const CENTURY_21_SKILLS = [
  'Creativity and Innovation',
  'Critical Thinking and Problem Solving',
  'Communication',
  'Collaboration',
  'Information Literacy',
  'Media Literacy',
  'ICT Literacy',
  'Flexibility and Adaptability',
  'Initiative and Self-Direction',
  'Social and Cross-Cultural Skills',
  'Productivity and Accountability',
  'Leadership and Responsibility'
] as const;

// Sustainable Development Goals (SDG)
export const SDG_GOALS = [
  { id: 1, name: 'No Poverty', nameTr: 'Yoksulluğa Son' },
  { id: 2, name: 'Zero Hunger', nameTr: 'Açlığa Son' },
  { id: 3, name: 'Good Health and Well-being', nameTr: 'Sağlık ve Kaliteli Yaşam' },
  { id: 4, name: 'Quality Education', nameTr: 'Nitelikli Eğitim' },
  { id: 5, name: 'Gender Equality', nameTr: 'Toplumsal Cinsiyet Eşitliği' },
  { id: 6, name: 'Clean Water and Sanitation', nameTr: 'Temiz Su ve Sanitasyon' },
  { id: 7, name: 'Affordable and Clean Energy', nameTr: 'Erişilebilir ve Temiz Enerji' },
  { id: 8, name: 'Decent Work and Economic Growth', nameTr: 'İnsana Yakışır İş ve Ekonomik Büyüme' },
  { id: 9, name: 'Industry, Innovation and Infrastructure', nameTr: 'Sanayi, Yenilikçilik ve Altyapı' },
  { id: 10, name: 'Reduced Inequalities', nameTr: 'Eşitsizliklerin Azaltılması' },
  { id: 11, name: 'Sustainable Cities and Communities', nameTr: 'Sürdürülebilir Şehirler ve Topluluklar' },
  { id: 12, name: 'Responsible Consumption and Production', nameTr: 'Sorumlu Üretim ve Tüketim' },
  { id: 13, name: 'Climate Action', nameTr: 'İklim Eylemi' },
  { id: 14, name: 'Life Below Water', nameTr: 'Sudaki Yaşam' },
  { id: 15, name: 'Life on Land', nameTr: 'Karasal Yaşam' },
  { id: 16, name: 'Peace, Justice and Strong Institutions', nameTr: 'Barış, Adalet ve Güçlü Kurumlar' },
  { id: 17, name: 'Partnerships for the Goals', nameTr: 'Hedefler İçin Ortaklıklar' }
] as const;

// Maarif Model Values
export const MAARIF_VALUES = [
  'Adalet',
  'Dostluk',
  'Dürüstlük',
  'Öz denetim',
  'Sabır',
  'Saygı',
  'Sevgi',
  'Sorumluluk',
  'Vatanseverlik',
  'Yardımseverlik'
] as const;

// Maarif Model Skills
export const MAARIF_SKILLS = [
  'Araştırma',
  'Eleştirel düşünme',
  'Yaratıcı düşünme',
  'İletişim',
  'İşbirliği',
  'Karar verme',
  'Problem çözme',
  'Girişimcilik',
  'Dijital beceriler'
] as const;
