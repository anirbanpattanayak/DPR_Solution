import { Global, Module } from '@nestjs/common';

import { AuditService } from './audit.service';
import { AuditWorkerService } from './audit-worker.service';
import { AuditController } from './audit.controller';
import { PermissionGuard } from '../access-control/guards/permission.guard';
import { PermissionResolverService } from '../access-control/resolver/permission-resolver.service';
import { UserRolesModule } from '../access-control/user-roles/user-roles.module';

@Global()
@Module({
  imports: [UserRolesModule],
  controllers: [AuditController],
  providers: [AuditService, AuditWorkerService, PermissionGuard, PermissionResolverService],
  exports: [AuditService],
})
export class AuditModule {}
