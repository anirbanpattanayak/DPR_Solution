import { Module } from '@nestjs/common';

import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { PermissionGuard } from '../guards/permission.guard';
import { PermissionResolverService } from '../resolver/permission-resolver.service';
import { UserRolesModule } from '../user-roles/user-roles.module';

@Module({
  imports: [UserRolesModule],
  controllers: [PermissionsController],
  providers: [PermissionsService, PermissionGuard, PermissionResolverService],
  exports: [PermissionsService],
})
export class PermissionsModule {}
