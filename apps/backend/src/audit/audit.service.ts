import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  userId?: string;
  module: string;
  action: string;
  resourceId?: string;
  decision: 'ALLOW' | 'DENY';
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  tenantId?: string;
}

const AUDIT_QUEUE_NAME = 'audit-logs';

/**
 * Distributed audit service using BullMQ.
 * Produces audit entries to Redis queue for async processing.
 * Falls back to direct DB write if queue is unavailable.
 */
@Injectable()
export class AuditService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AuditService.name);
  private queue: Queue | null = null;
  private isQueueHealthy = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    try {
      this.queue = new Queue(AUDIT_QUEUE_NAME, {
        connection: {
          host: this.config.get<string>('REDIS_HOST', 'localhost'),
          port: this.config.get<number>('REDIS_PORT', 6379),
          password: this.config.get<string>('REDIS_PASSWORD') || undefined,
          maxRetriesPerRequest: null,
        },
      });
      this.isQueueHealthy = true;
      this.logger.log('Audit queue connected');
    } catch (err) {
      this.logger.warn('Audit queue unavailable — using direct DB fallback');
    }
  }

  async onModuleDestroy() {
    await this.queue?.close().catch(() => {});
  }

  /**
   * Queue an audit entry. Non-blocking.
   * Falls back to direct DB write if queue is down.
   */
  log(entry: AuditEntry): void {
    this.logger.log(JSON.stringify({
      event: 'access_decision',
      userId: entry.userId ?? 'anonymous',
      module: entry.module,
      action: entry.action,
      decision: entry.decision,
      resourceId: entry.resourceId ?? null,
    }));

    if (this.queue && this.isQueueHealthy) {
      this.queue.add('audit-entry', entry, { removeOnComplete: 1000, removeOnFail: 5000 })
        .catch((err) => {
          this.isQueueHealthy = false;
          this.logger.warn(`Queue add failed, falling back to DB: ${err.message}`);
          this.writeDirectToDb(entry);
        });
    } else {
      this.writeDirectToDb(entry);
    }
  }

  /**
   * Query audit logs with filters. Tenant-scoped when tenantId provided.
   */
  async query(filters: {
    userId?: string;
    module?: string;
    decision?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
    tenantId?: string;
  }) {
    const where: Record<string, unknown> = {};
    if (filters.userId) where.userId = filters.userId;
    if (filters.module) where.module = filters.module;
    if (filters.decision) where.decision = filters.decision;
    if (filters.tenantId) where.tenantId = filters.tenantId;
    if (filters.startDate || filters.endDate) {
      const createdAt: Record<string, Date> = {};
      if (filters.startDate) createdAt.gte = filters.startDate;
      if (filters.endDate) createdAt.lte = filters.endDate;
      where.createdAt = createdAt;
    }

    return this.prisma.prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(filters.limit ?? 50, 200),
      skip: filters.offset ?? 0,
    });
  }

  async isHealthy(): Promise<boolean> {
    if (!this.queue) return false;
    try {
      await this.queue.getJobCounts();
      this.isQueueHealthy = true;
      return true;
    } catch {
      this.isQueueHealthy = false;
      return false;
    }
  }

  private writeDirectToDb(entry: AuditEntry): void {
    this.prisma.prisma.auditLog.create({
      data: {
        userId: entry.userId ?? null,
        module: entry.module,
        action: entry.action,
        resourceId: entry.resourceId ?? null,
        decision: entry.decision,
        reason: entry.reason ? entry.reason.slice(0, 500) : null,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ? entry.userAgent.slice(0, 255) : null,
        tenantId: entry.tenantId ?? null,
      },
    }).catch((err) => {
      this.logger.error(`Direct audit write failed: ${err.message}`);
    });
  }
}
