import type { UserRole, UserStatus } from "./api";

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  status: UserStatus;
  tenantId: string | null;
  createdAt: string;
}

export interface AssignTenantPayload {
  tenantId: string;
}

export interface AssignRolePayload {
  userId: string;
  roleId: string;
}
