import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

import type { PrismaClientLike } from './prisma.types';

type SharedDbModule = {
  prisma?: PrismaClientLike;
  PrismaClient?: new (...args: unknown[]) => PrismaClientLike;
  default?: {
    prisma?: PrismaClientLike;
    PrismaClient?: new (...args: unknown[]) => PrismaClientLike;
  };
};

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private client: PrismaClientLike | null = null;

  get prisma(): PrismaClientLike {
    if (!this.client) {
      throw new Error('Prisma client has not been initialized yet.');
    }

    return this.client;
  }

  get user() {
    return this.prisma.user;
  }

  async onModuleInit() {
    this.client = this.resolveClient();
    await this.client.$connect();
    this.logger.log('Connected to shared Prisma client');
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.$disconnect();
      this.logger.log('Disconnected from shared Prisma client');
    }
  }

  private resolveClient(): PrismaClientLike {
    try {
      const sharedDb = require('@dpr/db') as SharedDbModule;
      const clientFromSingleton = sharedDb.prisma ?? sharedDb.default?.prisma;

      if (clientFromSingleton) {
        return clientFromSingleton;
      }

      const PrismaClient = sharedDb.PrismaClient ?? sharedDb.default?.PrismaClient;

      if (PrismaClient) {
        return new PrismaClient();
      }

      throw new Error('No Prisma export was found in @dpr/db');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Prisma initialization failure';

      throw new Error(
        `Unable to initialize Prisma from the shared @dpr/db workspace package. ${message}`
      );
    }
  }
}
