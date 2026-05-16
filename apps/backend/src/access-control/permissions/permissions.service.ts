import { ConflictException, Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { CreatePermissionDto } from './dto/create-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async createPermission(dto: CreatePermissionDto) {
    const existing = await this.prisma.prisma.permission.findUnique({
      where: { module_action: { module: dto.module, action: dto.action } },
    });

    if (existing) {
      throw new ConflictException(
        `Permission "${dto.module}.${dto.action}" already exists`,
      );
    }

    return this.prisma.prisma.permission.create({
      data: { module: dto.module, action: dto.action },
    });
  }

  async getAllPermissions() {
    return this.prisma.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
    });
  }
}
