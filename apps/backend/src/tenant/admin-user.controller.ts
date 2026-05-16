import { Body, Controller, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { successResponse } from '../common/interfaces/api-response.interface';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionCacheService } from '../access-control/cache/permission-cache.service';

@Controller('v1/admin/users')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AdminUserController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionCache: PermissionCacheService,
  ) {}

  @Patch(':id/tenant')
  @RequirePermission('tenant.create')
  async assignTenant(
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() body: { tenantId: string },
  ) {
    const user = await this.prisma.prisma.user.update({
      where: { id: userId },
      data: { tenantId: body.tenantId },
      select: { id: true, email: true, tenantId: true },
    });

    await this.permissionCache.invalidate(userId);
    return successResponse(user, 'User assigned to tenant');
  }
}
