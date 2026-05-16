import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../guards/permission.guard';
import { RequirePermission } from '../decorators/require-permission.decorator';
import { PERMISSIONS } from '../constants/permissions.constants';
import { successResponse } from '../../common/interfaces/api-response.interface';
import { CreateRoleDto } from './dto/create-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { RolesService } from './roles.service';

@Controller('v1/roles')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @RequirePermission(PERMISSIONS.ROLE_CREATE)
  async createRole(@Body() dto: CreateRoleDto) {
    const role = await this.rolesService.createRole(dto);
    return successResponse(role, 'Role created successfully');
  }

  @Post(':roleId/permissions')
  @RequirePermission(PERMISSIONS.ROLE_ASSIGN)
  async assignPermissions(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @Body() dto: AssignPermissionsDto,
  ) {
    const role = await this.rolesService.assignPermissionsToRole(roleId, dto);
    return successResponse(role, 'Permissions assigned successfully');
  }

  @Get()
  @RequirePermission(PERMISSIONS.ROLE_VIEW)
  async getRoles() {
    const roles = await this.rolesService.getRoles();
    return successResponse(roles, 'Roles retrieved successfully');
  }
}
