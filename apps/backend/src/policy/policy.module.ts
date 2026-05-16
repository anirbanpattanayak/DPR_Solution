import { Global, Module } from '@nestjs/common';

import { PolicyController } from './policy.controller';
import { PolicySimulationController } from './policy-simulation.controller';
import { PolicyTestController } from './policy-test.controller';
import { PolicyService } from './policy.service';
import { PolicyEngineService } from './policy-engine.service';
import { PolicyDslEngine } from './policy-dsl.engine';
import { PolicyDslValidator } from './policy-dsl.validator';
import { PolicyResolverService } from './policy-resolver.service';
import { PolicyDebugService } from './policy-debug.service';
import { PolicyGuard } from './policy.guard';
import { ResourceLoaderService } from './resource-loader.service';
import { ResourceContextInterceptor } from './resource-context.interceptor';
import { PolicyDebugInterceptor } from './policy-debug.interceptor';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { PermissionResolverService } from '../access-control/resolver/permission-resolver.service';
import { UserRolesModule } from '../access-control/user-roles/user-roles.module';

@Global()
@Module({
  imports: [UserRolesModule],
  controllers: [PolicyController, PolicySimulationController, PolicyTestController],
  providers: [
    PolicyService,
    PolicyEngineService,
    PolicyDslEngine,
    PolicyDslValidator,
    PolicyResolverService,
    PolicyDebugService,
    PolicyGuard,
    ResourceLoaderService,
    ResourceContextInterceptor,
    PolicyDebugInterceptor,
    PermissionGuard,
    PermissionResolverService,
  ],
  exports: [
    PolicyEngineService,
    PolicyDslEngine,
    PolicyDslValidator,
    PolicyResolverService,
    PolicyDebugService,
    PolicyGuard,
    ResourceLoaderService,
    ResourceContextInterceptor,
    PolicyDebugInterceptor,
  ],
})
export class PolicyModule {}
