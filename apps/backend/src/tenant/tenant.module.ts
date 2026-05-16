import { Module } from '@nestjs/common';

import { TenantController } from './tenant.controller';
import { AdminUserController } from './admin-user.controller';
import { TenantService } from './tenant.service';
import { TenantInterceptor } from './tenant.interceptor';
import { TenantGuard } from './tenant.guard';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { PermissionResolverService } from '../access-control/resolver/permission-resolver.service';
import { UserRolesModule } from '../access-control/user-roles/user-roles.module';

@Module({
  imports: [UserRolesModule],
  controllers: [TenantController, AdminUserController],
  providers: [
    TenantService,
    TenantInterceptor,
    TenantGuard,
    PermissionGuard,
    PermissionResolverService,
  ],
  exports: [TenantService, TenantInterceptor, TenantGuard],
})
export class TenantModule {}
