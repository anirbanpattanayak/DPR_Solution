export interface SafeUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  tenantId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithPasswordHash extends SafeUser {
  passwordHash: string;
}
