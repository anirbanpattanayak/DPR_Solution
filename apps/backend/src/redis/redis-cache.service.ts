import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Distributed Redis cache with automatic local fallback.
 * If Redis is unreachable, falls back to in-memory Map.
 */
@Injectable()
export class RedisCacheService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private readonly client: Redis;
  private readonly fallback = new Map<string, { value: string; expiresAt: number }>();
  private isRedisHealthy = true;

  constructor(private readonly config: ConfigService) {
    this.client = new Redis({
      host: this.config.get<string>('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get<string>('REDIS_PASSWORD') || undefined,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 200, 2000),
      lazyConnect: true,
    });

    this.client.on('error', (err) => {
      if (this.isRedisHealthy) {
        this.logger.error(`Redis connection lost: ${err.message}`);
        this.isRedisHealthy = false;
      }
    });

    this.client.on('connect', () => {
      if (!this.isRedisHealthy) {
        this.logger.log('Redis connection restored');
        this.fallback.clear();
      }
      this.isRedisHealthy = true;
    });

    this.client.connect().catch(() => {
      this.isRedisHealthy = false;
      this.logger.warn('Redis unavailable at startup — using local fallback');
    });
  }

  async onModuleDestroy() {
    await this.client.quit().catch(() => {});
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      if (!this.isRedisHealthy) return this.getFromFallback<T>(key);
      const val = await this.client.get(key);
      return val ? (JSON.parse(val) as T) : null;
    } catch {
      return this.getFromFallback<T>(key);
    }
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    const serialized = JSON.stringify(value);
    try {
      if (!this.isRedisHealthy) {
        this.setInFallback(key, serialized, ttlSeconds);
        return;
      }
      await this.client.setex(key, ttlSeconds, serialized);
    } catch {
      this.setInFallback(key, serialized, ttlSeconds);
    }
  }

  async delete(key: string): Promise<void> {
    this.fallback.delete(key);
    try {
      if (this.isRedisHealthy) await this.client.del(key);
    } catch { /* best effort */ }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    // Clear matching fallback entries
    for (const k of this.fallback.keys()) {
      if (this.matchesPattern(k, pattern)) this.fallback.delete(k);
    }
    try {
      if (!this.isRedisHealthy) return;
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) await this.client.del(...keys);
    } catch { /* best effort */ }
  }

  async isHealthy(): Promise<boolean> {
    try {
      const res = await this.client.ping();
      return res === 'PONG';
    } catch {
      return false;
    }
  }

  getClient(): Redis {
    return this.client;
  }

  private getFromFallback<T>(key: string): T | null {
    const entry = this.fallback.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.fallback.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  private setInFallback(key: string, value: string, ttlSeconds: number): void {
    this.fallback.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    // Bound fallback size
    if (this.fallback.size > 5000) {
      const oldest = this.fallback.keys().next().value;
      if (oldest) this.fallback.delete(oldest);
    }
  }

  private matchesPattern(key: string, pattern: string): boolean {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    return regex.test(key);
  }
}
