import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  apiVersion: process.env.API_VERSION || 'v1',

  // Database
  databaseUrl: process.env.DATABASE_URL || '',
  mongodbUri: process.env.MONGODB_URI || '',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'development-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'development-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  // AI Providers
  ai: {
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      model: 'claude-sonnet-4-20250514',
      maxTokens: 4096,
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: 'gpt-4o',
      maxTokens: 4096,
    },
    google: {
      apiKey: process.env.GOOGLE_AI_API_KEY || '',
      model: 'gemini-1.5-pro',
      maxTokens: 4096,
    },
    qwen: {
      apiKey: process.env.QWEN_API_KEY || '',
      model: 'qwen-max',
      maxTokens: 4096,
    },
    deepseek: {
      apiKey: process.env.DEEPSEEK_API_KEY || '',
      model: 'deepseek-chat',
      maxTokens: 4096,
    },
    mistral: {
      apiKey: process.env.MISTRAL_API_KEY || '',
      model: 'mistral-large-latest',
      maxTokens: 4096,
    },
    kimi: {
      apiKey: process.env.KIMI_API_KEY || '',
      model: 'moonshot-v1-8k',
      maxTokens: 4096,
    },
    providerPriority: (process.env.AI_PROVIDER_PRIORITY || 'claude,gpt4,gemini,qwen,deepseek,mistral,kimi').split(','),
    timeout: 30000, // 30 seconds
    healthCheckInterval: 5 * 60 * 1000, // 5 minutes
  },

  // File Storage
  storage: {
    type: process.env.STORAGE_TYPE || 'local',
    local: {
      uploadPath: process.env.LOCAL_UPLOAD_PATH || './uploads',
    },
    s3: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      region: process.env.AWS_REGION || 'eu-central-1',
      bucket: process.env.AWS_S3_BUCKET || 'eduai-files',
    },
  },

  // Search
  meilisearch: {
    host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
    apiKey: process.env.MEILISEARCH_API_KEY || 'masterKey',
  },

  // Email
  email: {
    sendgridApiKey: process.env.SENDGRID_API_KEY || '',
    fromEmail: process.env.SENDGRID_FROM_EMAIL || 'noreply@eduai.com',
  },

  // Payment
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },
  iyzico: {
    apiKey: process.env.IYZICO_API_KEY || '',
    secretKey: process.env.IYZICO_SECRET_KEY || '',
    baseUrl: process.env.IYZICO_BASE_URL || 'https://sandbox-api.iyzipay.com',
  },

  // Rate Limiting
  rateLimit: {
    free: parseInt(process.env.RATE_LIMIT_FREE_REQUESTS_PER_HOUR || '5', 10),
    premium: parseInt(process.env.RATE_LIMIT_PREMIUM_REQUESTS_PER_HOUR || '100', 10),
    school: parseInt(process.env.RATE_LIMIT_SCHOOL_REQUESTS_PER_HOUR || '500', 10),
  },

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'debug',

  // Security
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30', 10),
};

// Validate required configuration
export function validateConfig(): void {
  const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET'];

  const missing = requiredEnvVars.filter((envVar) => !process.env[envVar]);

  if (missing.length > 0 && config.env === 'production') {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export default config;
