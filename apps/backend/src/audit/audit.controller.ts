import { Controller, Get, Query, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { PERMISSIONS } from '../access-control/constants/permissions.constants';
import { successResponse } from '../common/interfaces/api-response.interface';
import { AuditService } from './audit.service';

@Controller('v1/audit-logs')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermission(PERMISSIONS.POLICY_VIEW)
  async query(
    @Query('userId') userId?: string,
    @Query('module') module?: string,
    @Query('decision') decision?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const logs = await this.auditService.query({
      userId,
      module,
      decision,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
    return successResponse(logs, 'Audit logs retrieved');
  }
}
