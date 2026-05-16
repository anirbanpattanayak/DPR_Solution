import { Module } from '@nestjs/common';

import { UserRolesController } from './user-roles.controller';
import { UserRolesService } from './user-roles.service';
import { PermissionGuard } from '../guards/permission.guard';
import { PermissionResolverService } from '../resolver/permission-resolver.service';

@Module({
  controllers: [UserRolesController],
  providers: [UserRolesService, PermissionGuard, PermissionResolverService],
  exports: [UserRolesService],
})
export class UserRolesModule {}
