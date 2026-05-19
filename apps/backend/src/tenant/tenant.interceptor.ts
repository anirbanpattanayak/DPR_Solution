import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * Extracts tenantId from authenticated user (JWT only).
 * X-Tenant-Id header is NOT trusted — Zero Trust principle.
 */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.tenantId) {
      request.tenantId = user.tenantId;
    }

    return next.handle();
  }
}
