import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../guards/permission.guard';
import { RequirePermission } from '../decorators/require-permission.decorator';
import { PERMISSIONS } from '../constants/permissions.constants';
import { successResponse } from '../../common/interfaces/api-response.interface';
import { AssignRoleDto } from './dto/assign-role.dto';
import { UserRolesService } from './user-roles.service';

@Controller('v1/user-roles')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class UserRolesController {
  constructor(private readonly userRolesService: UserRolesService) {}

  @Post()
  @RequirePermission(PERMISSIONS.USER_ASSIGN_ROLE)
  async assignRole(@Body() dto: AssignRoleDto) {
    const assignment = await this.userRolesService.assignRoleToUser(dto);
    return successResponse(assignment, 'Role assigned successfully');
  }

  @Get(':userId')
  @RequirePermission(PERMISSIONS.ROLE_VIEW)
  async getUserRoles(@Param('userId', ParseUUIDPipe) userId: string) {
    const roles = await this.userRolesService.getUserRoles(userId);
    return successResponse(roles, 'User roles retrieved successfully');
  }
}
