import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSION_KEY } from '../constants/permissions.constants';
import { PermissionResolverService } from '../resolver/permission-resolver.service';

/**
 * Guard that checks if the authenticated user has the required permission.
 *
 * Flow:
 * 1. Extract user from request (set by JwtAuthGuard)
 * 2. Read required permission from route metadata
 * 3. Resolve permissions via resolver (cached)
 * 4. Attach permissions to request for downstream use
 * 5. Allow or deny access
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly resolver: PermissionResolverService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<string>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermission) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.id) {
      throw new UnauthorizedException('Authentication required');
    }

    // Resolve and attach permissions to request (avoids repeated lookups)
    if (!request.permissions) {
      request.permissions = await this.resolver.resolvePermissions(user.id);
    }

    if (!request.permissions.includes(requiredPermission)) {
      throw new ForbiddenException(
        'You do not have permission to perform this action',
      );
    }

    return true;
  }
}
