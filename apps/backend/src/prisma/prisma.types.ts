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

export interface PrismaClientLike {
  user: PrismaUserDelegate;
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
}
