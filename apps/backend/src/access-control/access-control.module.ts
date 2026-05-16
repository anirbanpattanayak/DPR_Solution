import { Module } from '@nestjs/common';

import { PermissionCacheModule } from './cache/permission-cache.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { UserRolesModule } from './user-roles/user-roles.module';
import { PermissionGuard } from './guards/permission.guard';
import { PermissionResolverService } from './resolver/permission-resolver.service';

@Module({
  imports: [PermissionCacheModule, UserRolesModule, RolesModule, PermissionsModule],
  providers: [PermissionGuard, PermissionResolverService],
  exports: [
    PermissionCacheModule,
    UserRolesModule,
    RolesModule,
    PermissionsModule,
    PermissionGuard,
    PermissionResolverService,
  ],
})
export class AccessControlModule {}
