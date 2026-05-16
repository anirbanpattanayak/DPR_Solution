import { Global, Module } from '@nestjs/common';

import { ScopeService } from './scope.service';
import { ScopeFilterService } from './scope-filter.service';
import { ScopeCacheService } from './scope-cache.service';
import { ScopeInterceptor } from './scope.interceptor';
import { ScopeController } from './scope.controller';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { PermissionResolverService } from '../access-control/resolver/permission-resolver.service';
import { UserRolesModule } from '../access-control/user-roles/user-roles.module';

@Global()
@Module({
  imports: [UserRolesModule],
  controllers: [ScopeController],
  providers: [
    ScopeService,
    ScopeFilterService,
    ScopeCacheService,
    ScopeInterceptor,
    PermissionGuard,
    PermissionResolverService,
  ],
  exports: [ScopeService, ScopeFilterService, ScopeCacheService, ScopeInterceptor],
})
export class ScopeModule {}
