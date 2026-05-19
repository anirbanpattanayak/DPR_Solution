import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { SKIP_TENANT_GUARD } from '../common/decorators/skip-tenant-guard.decorator';

/**
 * Global tenant isolation guard.
 * Enforces that authenticated users have a tenantId.
 * Attaches tenantId to request for downstream use.
 * Skips routes decorated with @SkipTenantGuard().
 * Skips unauthenticated requests (auth guard handles those).
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_GUARD, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // No user = unauthenticated route (JwtAuthGuard will reject if needed)
    if (!user) return true;

    // Authenticated user MUST have a tenantId
    if (!user.tenantId) {
      throw new ForbiddenException('User has no tenant assignment');
    }

    // Attach tenantId to request for downstream services
    request.tenantId = user.tenantId;
    return true;
  }
}
