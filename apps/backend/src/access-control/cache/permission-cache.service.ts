import { Injectable, Logger } from '@nestjs/common';

import { RedisCacheService } from '../../redis/redis-cache.service';

const CACHE_TTL_SECONDS = 300; // 5 minutes
const CACHE_KEY_PREFIX = 'permission';

/**
 * Distributed permission cache backed by Redis.
 * Tenant-aware keys: tenant:{tenantId}:permission:{userId}
 * Falls back to local cache via RedisCacheService when Redis is down.
 */
@Injectable()
export class PermissionCacheService {
  private readonly logger = new Logger(PermissionCacheService.name);

  constructor(private readonly redis: RedisCacheService) {}

  private buildKey(userId: string, tenantId?: string): string {
    if (tenantId) return `tenant:${tenantId}:${CACHE_KEY_PREFIX}:${userId}`;
    return `${CACHE_KEY_PREFIX}:${userId}`;
  }

  async get(userId: string, tenantId?: string): Promise<string[] | null> {
    return this.redis.get<string[]>(this.buildKey(userId, tenantId));
  }

  async set(userId: string, permissions: string[], tenantId?: string): Promise<void> {
    await this.redis.set(this.buildKey(userId, tenantId), permissions, CACHE_TTL_SECONDS);
  }

  async invalidate(userId: string, tenantId?: string): Promise<void> {
    await this.redis.delete(this.buildKey(userId, tenantId));
    this.logger.debug(`Cache invalidated for user ${userId}`);
  }

  async invalidateAll(tenantId?: string): Promise<void> {
    const pattern = tenantId
      ? `tenant:${tenantId}:${CACHE_KEY_PREFIX}:*`
      : `${CACHE_KEY_PREFIX}:*`;
    await this.redis.invalidatePattern(pattern);
    this.logger.debug('Permission cache cleared');
  }
}
