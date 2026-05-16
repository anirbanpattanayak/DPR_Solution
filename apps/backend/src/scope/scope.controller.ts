import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { RequirePermission } from '../access-control/decorators/require-permission.decorator';
import { PERMISSIONS } from '../access-control/constants/permissions.constants';
import { successResponse } from '../common/interfaces/api-response.interface';
import { ScopeService } from './scope.service';
import { AssignProjectDto, AssignSectionDto, AssignChainageDto } from './dto/assign-scope.dto';

@Controller('v1/scope')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class ScopeController {
  constructor(private readonly scopeService: ScopeService) {}

  @Post('project')
  @RequirePermission(PERMISSIONS.USER_ASSIGN_ROLE)
  async assignProject(@Body() dto: AssignProjectDto) {
    const result = await this.scopeService.assignProject(dto.userId, dto.projectId);
    return successResponse(result, 'Project scope assigned');
  }

  @Post('section')
  @RequirePermission(PERMISSIONS.USER_ASSIGN_ROLE)
  async assignSection(@Body() dto: AssignSectionDto) {
    const result = await this.scopeService.assignSection(dto.userId, dto.sectionId, dto.projectId);
    return successResponse(result, 'Section scope assigned');
  }

  @Post('chainage')
  @RequirePermission(PERMISSIONS.USER_ASSIGN_ROLE)
  async assignChainage(@Body() dto: AssignChainageDto) {
    const result = await this.scopeService.assignChainage(
      dto.userId, dto.startChainage, dto.endChainage, dto.projectId, dto.sectionId,
    );
    return successResponse(result, 'Chainage scope assigned');
  }

  @Get(':userId')
  @RequirePermission(PERMISSIONS.ROLE_VIEW)
  async getUserScope(@Param('userId', ParseUUIDPipe) userId: string) {
    const scope = await this.scopeService.getUserScope(userId);
    return successResponse(scope, 'User scope retrieved');
  }
}
