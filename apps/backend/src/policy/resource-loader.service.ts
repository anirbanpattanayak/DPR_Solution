import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { RedisCacheService } from '../redis/redis-cache.service';
import type { PolicyResourceContext } from './interfaces/policy-context.interface';

/** Only select fields needed for policy evaluation */
const RESOURCE_SELECT = {
  id: true, status: true, createdBy: true,
  projectId: true, sectionId: true, chainage: true, date: true,
  created_by: true, project_id: true, section_id: true,
};

const RESOURCE_CACHE_PREFIX = 'resource';
const RESOURCE_CACHE_TTL = 30; // 30s — short TTL for resource freshness
const REQUEST_CACHE_KEY = Symbol('resourceLoaderCache');

/**
 * Loads resource data for policy evaluation.
 * L1: per-request Map (dedup within same request)
 * L2: Redis (distributed, short TTL)
 * L3: Database (source of truth)
 */
@Injectable()
export class ResourceLoaderService {
  private readonly logger = new Logger(ResourceLoaderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisCacheService,
  ) {}

  async loadResource(
    module: string,
    resourceId: string | undefined,
    requestContext: PolicyResourceContext,
    request?: Record<string, unknown>,
  ): Promise<PolicyResourceContext> {
    if (!resourceId) return requestContext;

    const reqCache = this.getRequestCache(request);
    const cacheKey = `${module}:${resourceId}`;

    // L1: per-request dedup
    if (reqCache?.has(cacheKey)) {
      return { ...requestContext, ...reqCache.get(cacheKey)!, id: resourceId };
    }

    // L2: Redis distributed cache
    const redisKey = `${RESOURCE_CACHE_PREFIX}:${cacheKey}`;
    const cached = await this.redis.get<PolicyResourceContext>(redisKey);
    if (cached) {
      reqCache?.set(cacheKey, cached);
      return { ...requestContext, ...cached, id: resourceId };
    }

    // L3: Database
    const dbResource = await this.fetchFromDb(module, resourceId);
    if (!dbResource) return requestContext;

    reqCache?.set(cacheKey, dbResource);
    this.redis.set(redisKey, dbResource, RESOURCE_CACHE_TTL).catch(() => {});
    return { ...requestContext, ...dbResource, id: resourceId };
  }

  private getRequestCache(request?: Record<string, unknown>): Map<string, PolicyResourceContext> | null {
    if (!request) return null;
    if (!request[REQUEST_CACHE_KEY as unknown as string]) {
      request[REQUEST_CACHE_KEY as unknown as string] = new Map<string, PolicyResourceContext>();
    }
    return request[REQUEST_CACHE_KEY as unknown as string] as Map<string, PolicyResourceContext>;
  }

  private async fetchFromDb(module: string, id: string): Promise<PolicyResourceContext | null> {
    try {
      const delegate = this.getDelegate(module);
      if (!delegate) return null;

      const record = await delegate.findUnique({ where: { id }, select: RESOURCE_SELECT });
      if (!record) return null;

      return this.mapToContext(record as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  private getDelegate(module: string) {
    const client = this.prisma.prisma as unknown as Record<string, unknown>;
    const delegate = client[module];
    if (delegate && typeof (delegate as Record<string, unknown>).findUnique === 'function') {
      return delegate as { findUnique(args: Record<string, unknown>): Promise<unknown> };
    }
    return null;
  }

  private mapToContext(record: Record<string, unknown>): PolicyResourceContext {
    return {
      id: record.id as string | undefined,
      status: record.status as string | undefined,
      createdBy: (record.createdBy ?? record.created_by) as string | undefined,
      projectId: (record.projectId ?? record.project_id) as string | undefined,
      sectionId: (record.sectionId ?? record.section_id) as string | undefined,
      date: record.date as string | undefined,
      chainage: record.chainage as number | undefined,
    };
  }
}
