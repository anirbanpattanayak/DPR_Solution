import { PrismaClient, Prisma } from '../src/prisma-client-offline';

import { loadDbEnv } from './env';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function createDbClient() {
  loadDbEnv();

  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });
}

export const prisma = globalForPrisma.prisma ?? createDbClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export { Prisma };
export { PrismaClient };
