import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole, UserStatus } from '../src/prisma-client-offline';

import { loadDbEnv } from '../src/env';

const prisma = new PrismaClient({ log: ['warn', 'error'] });

/** All permissions following module.action pattern */
const PERMISSIONS = [
  { module: 'dpr', action: 'create' },
  { module: 'dpr', action: 'edit' },
  { module: 'dpr', action: 'submit' },
  { module: 'dpr', action: 'approve' },
  { module: 'dpr', action: 'delete' },
  { module: 'activity', action: 'create' },
  { module: 'activity', action: 'update' },
  { module: 'user', action: 'create' },
  { module: 'user', action: 'assign_role' },
  { module: 'role', action: 'create' },
  { module: 'role', action: 'view' },
  { module: 'role', action: 'assign' },
  { module: 'permission', action: 'create' },
  { module: 'permission', action: 'view' },
  { module: 'policy', action: 'create' },
  { module: 'policy', action: 'view' },
  { module: 'tenant', action: 'create' },
  { module: 'tenant', action: 'view' },
];

/** Role definitions with their assigned permissions */
const ROLES = {
  'Super Admin': PERMISSIONS.map((p) => `${p.module}.${p.action}`),
  'Project Manager': [
    'dpr.create', 'dpr.edit', 'dpr.submit', 'dpr.approve', 'dpr.delete',
    'activity.create', 'activity.update',
    'user.assign_role',
    'role.view',
    'permission.view',
  ],
  'Engineer': [
    'dpr.create', 'dpr.edit', 'dpr.submit',
    'activity.create', 'activity.update',
    'role.view',
    'permission.view',
  ],
};

async function seedPermissions() {
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { module_action: { module: perm.module, action: perm.action } },
      update: {},
      create: { module: perm.module, action: perm.action },
    });
  }
  console.log(`Seeded ${PERMISSIONS.length} permissions`);
}

async function seedRoles() {
  for (const [roleName, permKeys] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `${roleName} role` },
    });

    const permissions = await prisma.permission.findMany({
      where: {
        OR: permKeys.map((key) => {
          const [module, action] = key.split('.');
          return { module, action };
        }),
      },
    });

    for (const perm of permissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        update: {},
        create: { roleId: role.id, permissionId: perm.id },
      });
    }

    console.log(`Seeded role "${roleName}" with ${permissions.length} permissions`);
  }
}

async function seedDefaultTenant() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'default' },
    update: {},
    create: { name: 'Default Organization', slug: 'default', isActive: true },
  });
  console.log(`Seeded default tenant: ${tenant.name} (${tenant.id})`);
  return tenant.id;
}

async function seedAdminUser(tenantId: string) {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@admin.com';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'admin@123';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name: 'Admin', role: UserRole.ADMIN, status: UserStatus.ACTIVE, tenantId },
    create: {
      email,
      passwordHash,
      name: 'Admin',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      tenantId,
      emailVerifiedAt: new Date(),
    },
  });

  const superAdminRole = await prisma.role.findUnique({ where: { name: 'Super Admin' } });
  if (superAdminRole) {
    const existing = await prisma.userRoleAssignment.findFirst({
      where: { userId: user.id, roleId: superAdminRole.id, deletedAt: null },
    });

    if (!existing) {
      await prisma.userRoleAssignment.create({
        data: { userId: user.id, roleId: superAdminRole.id },
      });
    }
  }

  console.log(`Seeded admin user: ${email} (password: ${password}) with Super Admin role`);
}

async function main() {
  loadDbEnv();
  await seedPermissions();
  await seedRoles();
  const tenantId = await seedDefaultTenant();
  await seedAdminUser(tenantId);
  console.log('Seed completed successfully');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
