import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisCacheService } from '../redis/redis-cache.service';
import type { UserScope } from './interfaces/user-scope.interface';

const CACHE_KEY_PREFIX = 'scope';

@Injectable()
export class ScopeCacheService {
  private readonly logger = new Logger(ScopeCacheService.name);
  private readonly ttlSeconds: number;

  constructor(
    private readonly config: ConfigService,
    private readonly redis: RedisCacheService,
  ) {
    this.ttlSeconds = this.config.get<number>('SCOPE_CACHE_TTL', 300);
    this.logger.log(`Scope cache TTL: ${this.ttlSeconds}s`);
  }

  private buildKey(userId: string, tenantId?: string): string {
    if (tenantId) return `tenant:${tenantId}:${CACHE_KEY_PREFIX}:${userId}`;
    return `${CACHE_KEY_PREFIX}:${userId}`;
  }

  async get(userId: string, tenantId?: string): Promise<UserScope | null> {
    return this.redis.get<UserScope>(this.buildKey(userId, tenantId));
  }

  async set(userId: string, scope: UserScope, tenantId?: string): Promise<void> {
    await this.redis.set(this.buildKey(userId, tenantId), scope, this.ttlSeconds);
  }

  async invalidate(userId: string, tenantId?: string): Promise<void> {
    await this.redis.delete(this.buildKey(userId, tenantId));
    this.logger.debug(`Scope cache invalidated for user ${userId}`);
  }
}
