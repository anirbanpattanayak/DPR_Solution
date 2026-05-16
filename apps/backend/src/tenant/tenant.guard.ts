import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Validates tenant isolation:
 * - user.tenantId must match request.tenantId
 * - Blocks cross-tenant access attempts
 * - Skips validation if no tenantId is set (backward compat)
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const requestTenantId = request.tenantId;

    // No tenant context = skip (backward compat for non-tenant routes)
    if (!requestTenantId) return true;

    // Authenticated user must belong to the requested tenant
    if (!user?.tenantId) {
      throw new ForbiddenException('User has no tenant assignment');
    }

    if (user.tenantId !== requestTenantId) {
      throw new ForbiddenException('Cross-tenant access denied');
    }

    return true;
  }
}
