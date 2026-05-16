import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * Extracts tenantId from JWT payload or X-Tenant-Id header.
 * Attaches to request.tenantId for downstream use.
 * Priority: JWT > Header
 */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Priority 1: tenantId from authenticated user (JWT)
    if (user?.tenantId) {
      request.tenantId = user.tenantId;
    } else {
      // Priority 2: X-Tenant-Id header (for service-to-service or pre-auth)
      const headerTenantId = request.headers['x-tenant-id'];
      if (headerTenantId && typeof headerTenantId === 'string') {
        request.tenantId = headerTenantId;
      }
    }

    return next.handle();
  }
}
