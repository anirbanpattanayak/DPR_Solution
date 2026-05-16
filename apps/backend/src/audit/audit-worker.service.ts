import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Worker, Job } from 'bullmq';

import { PrismaService } from '../prisma/prisma.service';
import type { AuditEntry } from './audit.service';

const AUDIT_QUEUE_NAME = 'audit-logs';
const BATCH_SIZE = 50;
const BATCH_TIMEOUT_MS = 3000;

/**
 * BullMQ worker that consumes audit entries and batch-inserts to DB.
 * Runs in the same process but can be extracted to a standalone worker.
 */
@Injectable()
export class AuditWorkerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AuditWorkerService.name);
  private worker: Worker | null = null;
  private batch: AuditEntry[] = [];
  private batchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    this.worker = new Worker(
      AUDIT_QUEUE_NAME,
      async (job: Job<AuditEntry>) => {
        this.batch.push(job.data);
        if (this.batch.length >= BATCH_SIZE) {
          await this.flushBatch();
        } else if (!this.batchTimer) {
          this.batchTimer = setTimeout(() => this.flushBatch(), BATCH_TIMEOUT_MS);
        }
      },
      {
        connection: {
          host: this.config.get<string>('REDIS_HOST', 'localhost'),
          port: this.config.get<number>('REDIS_PORT', 6379),
          password: this.config.get<string>('REDIS_PASSWORD') || undefined,
          maxRetriesPerRequest: null,
        },
        concurrency: 10,
      },
    );

    this.worker.on('failed', (job, err) => {
      this.logger.error(`Audit job ${job?.id} failed: ${err.message}`);
    });

    this.logger.log('Audit worker started');
  }

  async onModuleDestroy() {
    await this.flushBatch();
    if (this.batchTimer) clearTimeout(this.batchTimer);
    await this.worker?.close().catch(() => {});
  }

  private async flushBatch(): Promise<void> {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    if (this.batch.length === 0) return;

    const entries = this.batch.splice(0, this.batch.length);

    try {
      const data = entries.map((e) => ({
        userId: e.userId ?? null,
        module: e.module,
        action: e.action,
        resourceId: e.resourceId ?? null,
        decision: e.decision,
        reason: e.reason ? e.reason.slice(0, 500) : null,
        ipAddress: e.ipAddress ?? null,
        userAgent: e.userAgent ? e.userAgent.slice(0, 255) : null,
        tenantId: e.tenantId ?? null,
      }));

      await this.prisma.prisma.auditLog.createMany({ data });
      this.logger.debug(`Audit batch written: ${entries.length} entries`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown';
      this.logger.error(`Audit batch write failed (${entries.length} entries): ${msg}`);
    }
  }
}
