import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import config from '../../config';
import logger from '../../config/logger';
import { prisma, redis } from '../../config/database';

export interface GenerationOptions {
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

export interface GenerationResult {
  content: string;
  provider: string;
  model: string;
  tokensUsed: number;
  responseTimeMs: number;
}

interface ProviderHealth {
  provider: string;
  status: 'healthy' | 'degraded' | 'down';
  lastCheck: Date;
  avgResponseTimeMs: number;
  errorRatePercent: number;
  consecutiveFailures: number;
}

// Abstract base class for AI providers
abstract class BaseAIProvider {
  abstract name: string;
  abstract generate(prompt: string, options: GenerationOptions): Promise<GenerationResult>;
  abstract healthCheck(): Promise<boolean>;
}

// Claude (Anthropic) Provider
class ClaudeProvider extends BaseAIProvider {
  name = 'claude';
  private client: Anthropic;

  constructor() {
    super();
    this.client = new Anthropic({ apiKey: config.ai.anthropic.apiKey });
  }

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    const startTime = Date.now();

    const response = await this.client.messages.create({
      model: config.ai.anthropic.model,
      max_tokens: options.maxTokens || config.ai.anthropic.maxTokens,
      messages: [{ role: 'user', content: prompt }],
      ...(options.systemPrompt && { system: options.systemPrompt }),
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    const content = textBlock && 'text' in textBlock ? textBlock.text : '';

    return {
      content,
      provider: this.name,
      model: config.ai.anthropic.model,
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
      responseTimeMs: Date.now() - startTime,
    };
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.messages.create({
        model: config.ai.anthropic.model,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hi' }],
      });
      return true;
    } catch {
      return false;
    }
  }
}

// OpenAI (GPT-4) Provider
class OpenAIProvider extends BaseAIProvider {
  name = 'gpt4';
  private client: OpenAI;

  constructor() {
    super();
    this.client = new OpenAI({ apiKey: config.ai.openai.apiKey });
  }

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    const startTime = Date.now();

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    const response = await this.client.chat.completions.create({
      model: config.ai.openai.model,
      max_tokens: options.maxTokens || config.ai.openai.maxTokens,
      temperature: options.temperature || 0.7,
      messages,
    });

    return {
      content: response.choices[0]?.message?.content || '',
      provider: this.name,
      model: config.ai.openai.model,
      tokensUsed: response.usage?.total_tokens || 0,
      responseTimeMs: Date.now() - startTime,
    };
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.chat.completions.create({
        model: config.ai.openai.model,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hi' }],
      });
      return true;
    } catch {
      return false;
    }
  }
}

// Google Gemini Provider (placeholder - actual implementation would use Google's SDK)
class GeminiProvider extends BaseAIProvider {
  name = 'gemini';

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    // Placeholder - would use Google Generative AI SDK
    throw new Error('Gemini provider not implemented');
  }

  async healthCheck(): Promise<boolean> {
    return false;
  }
}

// Qwen Provider (placeholder)
class QwenProvider extends BaseAIProvider {
  name = 'qwen';

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    throw new Error('Qwen provider not implemented');
  }

  async healthCheck(): Promise<boolean> {
    return false;
  }
}

// DeepSeek Provider (placeholder)
class DeepSeekProvider extends BaseAIProvider {
  name = 'deepseek';

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    throw new Error('DeepSeek provider not implemented');
  }

  async healthCheck(): Promise<boolean> {
    return false;
  }
}

// Mistral Provider (placeholder)
class MistralProvider extends BaseAIProvider {
  name = 'mistral';

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    throw new Error('Mistral provider not implemented');
  }

  async healthCheck(): Promise<boolean> {
    return false;
  }
}

// Kimi Provider (placeholder)
class KimiProvider extends BaseAIProvider {
  name = 'kimi';

  async generate(prompt: string, options: GenerationOptions): Promise<GenerationResult> {
    throw new Error('Kimi provider not implemented');
  }

  async healthCheck(): Promise<boolean> {
    return false;
  }
}

// Main AI Provider Router with Failover
export class AIProviderRouter {
  private providers: Map<string, BaseAIProvider> = new Map();
  private providerPriority: string[] = [];
  private healthCache: Map<string, ProviderHealth> = new Map();
  private healthCheckInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.initializeProviders();
    this.loadProviderPriority();
    this.startHealthChecks();
  }

  private initializeProviders(): void {
    // Initialize providers based on available API keys
    if (config.ai.anthropic.apiKey) {
      this.providers.set('claude', new ClaudeProvider());
    }

    if (config.ai.openai.apiKey) {
      this.providers.set('gpt4', new OpenAIProvider());
    }

    if (config.ai.google.apiKey) {
      this.providers.set('gemini', new GeminiProvider());
    }

    if (config.ai.qwen.apiKey) {
      this.providers.set('qwen', new QwenProvider());
    }

    if (config.ai.deepseek.apiKey) {
      this.providers.set('deepseek', new DeepSeekProvider());
    }

    if (config.ai.mistral.apiKey) {
      this.providers.set('mistral', new MistralProvider());
    }

    if (config.ai.kimi.apiKey) {
      this.providers.set('kimi', new KimiProvider());
    }

    logger.info(`Initialized ${this.providers.size} AI providers`);
  }

  private async loadProviderPriority(): Promise<void> {
    try {
      // Try to load from database
      const setting = await prisma.systemSetting.findUnique({
        where: { key: 'ai_provider_priority' },
      });

      if (setting?.value) {
        this.providerPriority = setting.value as string[];
      } else {
        this.providerPriority = config.ai.providerPriority;
      }

      // Filter to only include initialized providers
      this.providerPriority = this.providerPriority.filter((p) => this.providers.has(p));

      logger.info(`AI Provider priority: ${this.providerPriority.join(' -> ')}`);
    } catch (error) {
      logger.warn('Could not load provider priority from database, using config');
      this.providerPriority = config.ai.providerPriority.filter((p) => this.providers.has(p));
    }
  }

  private startHealthChecks(): void {
    // Run initial health checks
    this.runHealthChecks();

    // Schedule periodic health checks
    this.healthCheckInterval = setInterval(() => {
      this.runHealthChecks();
    }, config.ai.healthCheckInterval);
  }

  private async runHealthChecks(): Promise<void> {
    for (const [name, provider] of this.providers) {
      try {
        const startTime = Date.now();
        const isHealthy = await provider.healthCheck();
        const responseTime = Date.now() - startTime;

        const currentHealth = this.healthCache.get(name);

        const newHealth: ProviderHealth = {
          provider: name,
          status: isHealthy ? 'healthy' : 'down',
          lastCheck: new Date(),
          avgResponseTimeMs: currentHealth
            ? (currentHealth.avgResponseTimeMs * 0.7 + responseTime * 0.3)
            : responseTime,
          errorRatePercent: isHealthy
            ? Math.max(0, (currentHealth?.errorRatePercent || 0) - 5)
            : Math.min(100, (currentHealth?.errorRatePercent || 0) + 20),
          consecutiveFailures: isHealthy ? 0 : (currentHealth?.consecutiveFailures || 0) + 1,
        };

        // Mark as degraded if response time is too high
        if (isHealthy && newHealth.avgResponseTimeMs > 10000) {
          newHealth.status = 'degraded';
        }

        this.healthCache.set(name, newHealth);

        // Cache in Redis for dashboard
        await redis.hset(`ai_health:${name}`, {
          status: newHealth.status,
          lastCheck: newHealth.lastCheck.toISOString(),
          avgResponseTimeMs: newHealth.avgResponseTimeMs.toString(),
          errorRatePercent: newHealth.errorRatePercent.toString(),
          consecutiveFailures: newHealth.consecutiveFailures.toString(),
        });
        await redis.expire(`ai_health:${name}`, 600); // 10 minutes TTL
      } catch (error) {
        logger.error(`Health check failed for ${name}:`, error);
      }
    }
  }

  private async isProviderHealthy(providerName: string): Promise<boolean> {
    const health = this.healthCache.get(providerName);

    if (!health) return true; // Assume healthy if no data

    // Consider down if too many consecutive failures
    if (health.consecutiveFailures >= 3) {
      // Check if cooldown period has passed (5 minutes)
      const cooldownTime = 5 * 60 * 1000;
      if (Date.now() - health.lastCheck.getTime() < cooldownTime) {
        return false;
      }
    }

    return health.status !== 'down';
  }

  // Main generation method with failover
  async generate(prompt: string, options: GenerationOptions = {}): Promise<GenerationResult> {
    const errors: Array<{ provider: string; error: string }> = [];

    for (const providerName of this.providerPriority) {
      const provider = this.providers.get(providerName);

      if (!provider) continue;

      if (!(await this.isProviderHealthy(providerName))) {
        logger.debug(`Skipping unhealthy provider: ${providerName}`);
        continue;
      }

      try {
        logger.info(`Attempting generation with provider: ${providerName}`);

        // Add timeout wrapper
        const result = await Promise.race([
          provider.generate(prompt, options),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), config.ai.timeout)
          ),
        ]);

        // Update successful usage stats
        await this.logUsage(providerName, true, result.responseTimeMs);

        logger.info(`Successfully generated content with ${providerName}`, {
          tokens: result.tokensUsed,
          responseTime: result.responseTimeMs,
        });

        return result;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.warn(`Provider ${providerName} failed:`, errorMessage);
        errors.push({ provider: providerName, error: errorMessage });

        // Update failure stats
        await this.logUsage(providerName, false);

        // Mark provider as degraded
        const health = this.healthCache.get(providerName);
        if (health) {
          health.consecutiveFailures += 1;
          if (health.consecutiveFailures >= 3) {
            health.status = 'down';
          }
        }
      }
    }

    // All providers failed
    logger.error('All AI providers failed', { errors });
    throw new Error(`All AI providers failed: ${JSON.stringify(errors)}`);
  }

  private async logUsage(provider: string, success: boolean, responseTime?: number): Promise<void> {
    try {
      // Update health metrics in database periodically
      const health = this.healthCache.get(provider);
      if (health) {
        await prisma.aIProviderHealth.upsert({
          where: { provider },
          update: {
            status: health.status,
            lastCheck: health.lastCheck,
            avgResponseTimeMs: Math.round(health.avgResponseTimeMs),
            errorRatePercent: health.errorRatePercent,
            consecutiveFailures: health.consecutiveFailures,
          },
          create: {
            provider,
            status: health.status,
            lastCheck: health.lastCheck,
            avgResponseTimeMs: Math.round(health.avgResponseTimeMs),
            errorRatePercent: health.errorRatePercent,
            consecutiveFailures: health.consecutiveFailures,
          },
        });
      }
    } catch (error) {
      logger.error('Failed to log AI usage:', error);
    }
  }

  // Get all provider health statuses
  async getHealthStatus(): Promise<ProviderHealth[]> {
    return Array.from(this.healthCache.values());
  }

  // Update provider priority (admin function)
  async updatePriority(newPriority: string[]): Promise<void> {
    // Validate all providers exist
    for (const provider of newPriority) {
      if (!this.providers.has(provider)) {
        throw new Error(`Unknown provider: ${provider}`);
      }
    }

    this.providerPriority = newPriority;

    // Save to database
    await prisma.systemSetting.upsert({
      where: { key: 'ai_provider_priority' },
      update: { value: newPriority },
      create: { key: 'ai_provider_priority', value: newPriority },
    });

    logger.info(`Updated AI provider priority: ${newPriority.join(' -> ')}`);
  }

  // Cleanup
  destroy(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}

// Singleton instance
export const aiRouter = new AIProviderRouter();
