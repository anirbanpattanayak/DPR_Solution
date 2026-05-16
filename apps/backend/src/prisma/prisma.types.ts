import type { SafeUser, UserWithPasswordHash } from '../common/interfaces/safe-user.interface';

export interface PrismaUserDelegate {
  findUnique(args: {
    where: { id?: string; email?: string };
    select?: Record<string, boolean>;
  }): Promise<SafeUser | UserWithPasswordHash | null>;
  create(args: {
    data: {
      email: string;
      name: string | null;
      passwordHash: string;
    };
    select?: Record<string, boolean>;
  }): Promise<SafeUser>;
}

export interface RoleRecord {
  id: string;
  name: string;
  description: string | null;
  createdBy: string | null;
  createdAt: Date;
  deletedAt: Date | null;
}

export interface PermissionRecord {
  id: string;
  module: string;
  action: string;
}

export interface RolePermissionRecord {
  roleId: string;
  permissionId: string;
  assignedAt: Date;
  permission: PermissionRecord;
}

export interface UserRoleAssignmentRecord {
  userId: string;
  roleId: string;
  projectId: string | null;
  assignedBy: string | null;
  assignedAt: Date;
  deletedAt: Date | null;
  role: RoleRecord & { rolePermissions: RolePermissionRecord[] };
}

export interface PrismaDelegate<T> {
  findUnique(args: Record<string, unknown>): Promise<T | null>;
  findFirst(args?: Record<string, unknown>): Promise<T | null>;
  findMany(args?: Record<string, unknown>): Promise<T[]>;
  create(args: Record<string, unknown>): Promise<T>;
  createMany(args: Record<string, unknown>): Promise<{ count: number }>;
  update(args: Record<string, unknown>): Promise<T>;
  delete(args: Record<string, unknown>): Promise<T>;
}

export interface UserProjectMapRecord {
  id: string;
  userId: string;
  projectId: string;
  assignedAt: Date;
}

export interface UserSectionMapRecord {
  id: string;
  userId: string;
  sectionId: string;
  projectId: string;
  assignedAt: Date;
}

export interface UserChainageMapRecord {
  id: string;
  userId: string;
  sectionId: string | null;
  projectId: string | null;
  startChainage: number;
  endChainage: number;
  assignedAt: Date;
}

export interface PolicyRecord {
  id: string;
  name: string | null;
  module: string;
  action: string;
  condition: string;
  conditionDsl: unknown | null;
  effect: 'ALLOW' | 'DENY';
  priority: number;
  description: string | null;
  category: string | null;
  tags: string[];
  version: number;
  riskLevel: string | null;
  isActive: boolean;
  tenantId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PolicyTemplateRecord {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  conditionDsl: unknown;
  module: string | null;
  action: string | null;
  tenantId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  action: string;
  module: string;
  resourceId: string | null;
  decision: string;
  reason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  tenantId: string | null;
  createdAt: Date;
}

export interface TenantRecord {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TransactionClient {
  user: PrismaDelegate<unknown>;
  role: PrismaDelegate<RoleRecord>;
  permission: PrismaDelegate<PermissionRecord>;
  rolePermission: PrismaDelegate<RolePermissionRecord>;
  userRoleAssignment: PrismaDelegate<UserRoleAssignmentRecord>;
  userProjectMap: PrismaDelegate<UserProjectMapRecord>;
  userSectionMap: PrismaDelegate<UserSectionMapRecord>;
  userChainageMap: PrismaDelegate<UserChainageMapRecord>;
  policy: PrismaDelegate<PolicyRecord>;
  policyTemplate: PrismaDelegate<PolicyTemplateRecord>;
  auditLog: PrismaDelegate<AuditLogRecord>;
  tenant: PrismaDelegate<TenantRecord>;
}

export interface PrismaClientLike extends TransactionClient {
  user: PrismaUserDelegate & PrismaDelegate<unknown>;
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  $transaction<T>(fn: (tx: TransactionClient) => Promise<T>): Promise<T>;
}
