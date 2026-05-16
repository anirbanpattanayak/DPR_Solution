import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { successResponse } from '../common/interfaces/api-response.interface';
import { TenantService, type CreateTenantDto, type UpdateTenantDto } from './tenant.service';

@Controller('v1/admin/tenants')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post()
  @RequirePermission('tenant.create')
  async create(@Body() dto: CreateTenantDto) {
    const tenant = await this.tenantService.create(dto);
    return successResponse(tenant, 'Tenant created');
  }

  @Get()
  @RequirePermission('tenant.view')
  async findAll() {
    const tenants = await this.tenantService.findAll();
    return successResponse(tenants, 'Tenants retrieved');
  }

  @Patch(':id')
  @RequirePermission('tenant.create')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTenantDto) {
    const tenant = await this.tenantService.update(id, dto);
    return successResponse(tenant, 'Tenant updated');
  }
}
