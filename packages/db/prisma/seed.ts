import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole, UserStatus } from '../src/prisma-client-offline';

import { loadDbEnv } from '../src/env';

const prisma = new PrismaClient({
  log: ['warn', 'error'],
});

async function main() {
  loadDbEnv();

  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@dpr.local';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
  const now = new Date();

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      name: 'DPR Admin',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
    },
    create: {
      email,
      passwordHash,
      name: 'DPR Admin',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: now,
    },
  });

  console.log(`Seeded admin user: ${email}`);
}

main()
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
