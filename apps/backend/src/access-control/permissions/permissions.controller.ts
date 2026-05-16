import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../guards/permission.guard';
import { RequirePermission } from '../decorators/require-permission.decorator';
import { PERMISSIONS } from '../constants/permissions.constants';
import { successResponse } from '../../common/interfaces/api-response.interface';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { PermissionsService } from './permissions.service';

@Controller('v1/permissions')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Post()
  @RequirePermission(PERMISSIONS.PERMISSION_CREATE)
  async createPermission(@Body() dto: CreatePermissionDto) {
    const permission = await this.permissionsService.createPermission(dto);
    return successResponse(permission, 'Permission created successfully');
  }

  @Get()
  @RequirePermission(PERMISSIONS.PERMISSION_VIEW)
  async getAllPermissions() {
    const permissions = await this.permissionsService.getAllPermissions();
    return successResponse(permissions, 'Permissions retrieved successfully');
  }
}
