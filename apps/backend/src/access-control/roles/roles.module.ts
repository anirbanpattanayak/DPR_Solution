import { Module } from '@nestjs/common';

import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { PermissionGuard } from '../guards/permission.guard';
import { PermissionResolverService } from '../resolver/permission-resolver.service';
import { UserRolesModule } from '../user-roles/user-roles.module';

@Module({
  imports: [UserRolesModule],
  controllers: [RolesController],
  providers: [RolesService, PermissionGuard, PermissionResolverService],
  exports: [RolesService],
})
export class RolesModule {}
