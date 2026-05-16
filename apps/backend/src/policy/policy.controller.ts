import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseFilters, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { PERMISSIONS } from '../access-control/constants/permissions.constants';
import { successResponse } from '../common/interfaces/api-response.interface';
import { PolicyService } from './policy.service';
import { CreatePolicyDto, UpdatePolicyDto } from './dto/policy.dto';
import { PolicyExceptionFilter } from './filters/policy-exception.filter';

interface AuthenticatedRequest {
  user: { tenantId?: string };
  tenantId?: string;
}

@Controller('v1/policies')
@UseGuards(JwtAuthGuard, PermissionGuard)
@UseFilters(PolicyExceptionFilter)
export class PolicyController {
  constructor(private readonly policyService: PolicyService) {}

  @Post()
  @RequirePermission(PERMISSIONS.POLICY_CREATE)
  async create(@Body() dto: CreatePolicyDto, @Req() req: AuthenticatedRequest) {
    const tenantId = req.tenantId ?? req.user.tenantId;
    const policy = await this.policyService.create(dto, tenantId);
    return successResponse(policy, 'Policy created');
  }

  @Get()
  @RequirePermission(PERMISSIONS.POLICY_VIEW)
  async findAll(@Req() req: AuthenticatedRequest) {
    const tenantId = req.tenantId ?? req.user.tenantId;
    const policies = await this.policyService.findAll(tenantId);
    return successResponse(policies, 'Policies retrieved');
  }

  @Patch(':id')
  @RequirePermission(PERMISSIONS.POLICY_CREATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePolicyDto, @Req() req: AuthenticatedRequest) {
    const tenantId = req.tenantId ?? req.user.tenantId;
    const policy = await this.policyService.update(id, dto, tenantId);
    return successResponse(policy, 'Policy updated');
  }

  @Delete(':id')
  @RequirePermission(PERMISSIONS.POLICY_CREATE)
  async remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) {
    const tenantId = req.tenantId ?? req.user.tenantId;
    await this.policyService.remove(id, tenantId);
    return successResponse(null, 'Policy deleted');
  }
}
