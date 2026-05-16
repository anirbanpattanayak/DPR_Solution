import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { PermissionCacheService } from '../cache/permission-cache.service';
import { AssignRoleDto } from './dto/assign-role.dto';

@Injectable()
export class UserRolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: PermissionCacheService,
  ) {}

  async assignRoleToUser(dto: AssignRoleDto) {
    return this.prisma.prisma.$transaction(async (tx) => {
      const [user, role] = await Promise.all([
        tx.user.findUnique({ where: { id: dto.userId } }),
        tx.role.findUnique({ where: { id: dto.roleId } }),
      ]);

      if (!user) throw new NotFoundException('User not found');
      if (!role) throw new NotFoundException('Role not found');

      // Check duplicate using composite unique (userId + roleId + projectId)
      const existing = await tx.userRoleAssignment.findFirst({
        where: {
          userId: dto.userId,
          roleId: dto.roleId,
          projectId: dto.projectId ?? null,
          deletedAt: null,
        },
      });

      if (existing) {
        throw new ConflictException('Role already assigned to user for this scope');
      }

      const assignment = await tx.userRoleAssignment.create({
        data: {
          userId: dto.userId,
          roleId: dto.roleId,
          projectId: dto.projectId ?? null,
        },
        include: { role: true },
      });

      this.cache.invalidate(dto.userId).catch(() => {});
      return assignment;
    });
  }

  async getUserRoles(userId: string) {
    return this.prisma.prisma.userRoleAssignment.findMany({
      where: { userId, deletedAt: null },
      include: {
        role: {
          include: { rolePermissions: { include: { permission: true } } },
        },
      },
    });
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const cached = await this.cache.get(userId);
    if (cached) return cached;

    const assignments = await this.getUserRoles(userId);

    const permissions = new Set<string>();
    for (const assignment of assignments) {
      for (const rp of assignment.role.rolePermissions) {
        permissions.add(`${rp.permission.module}.${rp.permission.action}`);
      }
    }

    const result = Array.from(permissions);
    await this.cache.set(userId, result);
    return result;
  }
}
