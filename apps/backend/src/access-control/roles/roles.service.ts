import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { PermissionCacheService } from '../cache/permission-cache.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: PermissionCacheService,
  ) {}

  async createRole(dto: CreateRoleDto) {
    const existing = await this.prisma.prisma.role.findUnique({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException(`Role "${dto.name}" already exists`);
    }

    return this.prisma.prisma.role.create({
      data: { name: dto.name, description: dto.description },
    });
  }

  async assignPermissionsToRole(roleId: string, dto: AssignPermissionsDto) {
    return this.prisma.prisma.$transaction(async (tx) => {
      const role = await tx.role.findUnique({ where: { id: roleId } });

      if (!role) {
        throw new NotFoundException('Role not found');
      }

      const permissions = await tx.permission.findMany({
        where: { id: { in: dto.permissionIds } },
      });

      if (permissions.length !== dto.permissionIds.length) {
        throw new NotFoundException('One or more permissions not found');
      }

      const data = dto.permissionIds.map((permissionId) => ({
        roleId,
        permissionId,
      }));

      await tx.rolePermission.createMany({ data, skipDuplicates: true });

      // Invalidate cache for all users with this role
      await this.invalidateCacheForRole(roleId);

      return tx.role.findUnique({
        where: { id: roleId },
        include: { rolePermissions: { include: { permission: true } } },
      });
    });
  }

  async getRoles() {
    return this.prisma.prisma.role.findMany({
      where: { deletedAt: null },
      include: { rolePermissions: { include: { permission: true } } },
    });
  }

  private async invalidateCacheForRole(roleId: string) {
    const assignments = await this.prisma.prisma.userRoleAssignment.findMany({
      where: { roleId, deletedAt: null },
      select: { userId: true },
    });

    await Promise.all(assignments.map(({ userId }) => this.cache.invalidate(userId)));
  }
}
