import { Controller, Get } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { RedisCacheService } from '../redis/redis-cache.service';
import { AuditService } from '../audit/audit.service';
import { SkipTenantGuard } from '../common/decorators/skip-tenant-guard.decorator';

@SkipTenantGuard()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisCacheService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async check() {
    const [db, redis, queue] = await Promise.all([
      this.checkDb(),
      this.redis.isHealthy(),
      this.audit.isHealthy(),
    ]);

    const status = db && redis ? 'ok' : 'degraded';

    return {
      status,
      timestamp: new Date().toISOString(),
      services: {
        database: db ? 'up' : 'down',
        redis: redis ? 'up' : 'down',
        queue: queue ? 'up' : 'down',
      },
    };
  }

  private async checkDb(): Promise<boolean> {
    try {
      await this.prisma.prisma.$connect();
      return true;
    } catch {
      return false;
    }
  }
}
