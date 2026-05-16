import { Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { PERMISSIONS } from '../access-control/constants/permissions.constants';
import { PolicyGuard } from '../policy/policy.guard';
import { ResourceContextInterceptor } from '../policy/resource-context.interceptor';
import { ScopeInterceptor } from '../scope/scope.interceptor';
import { successResponse } from '../common/interfaces/api-response.interface';
import { DprService } from './dpr.service';

/**
 * Example DPR controller demonstrating full access pipeline:
 * Auth → RBAC → ABAC Policy → Scope Filter → Data
 */
@Controller('v1/dpr')
@UseGuards(JwtAuthGuard, PermissionGuard, PolicyGuard)
@UseInterceptors(ResourceContextInterceptor, ScopeInterceptor)
export class DprController {
  constructor(private readonly dprService: DprService) {}

  @Get()
  @RequirePermission(PERMISSIONS.DPR_CREATE)
  async getDprs(@Req() req: { scope: unknown }) {
    const dprs = await this.dprService.getDprs(req.scope as never);
    return successResponse(dprs, 'DPRs retrieved with scope + policy filtering');
  }

  @Get(':id')
  @RequirePermission(PERMISSIONS.DPR_EDIT)
  async getDprById(@Param('id', ParseUUIDPipe) id: string, @Req() req: { scope: unknown }) {
    const dpr = await this.dprService.getDprById(id, req.scope as never);
    return successResponse(dpr, 'DPR retrieved');
  }

  @Post()
  @RequirePermission(PERMISSIONS.DPR_CREATE)
  createDpr() {
    return successResponse(null, 'DPR created successfully');
  }
}
