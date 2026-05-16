import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

import { ScopeService } from './scope.service';

/**
 * Interceptor that attaches user scope to the request object.
 * After this runs, request.scope is available to controllers/services.
 *
 * Pipeline: JwtAuthGuard → PermissionGuard → ScopeInterceptor → Controller
 */
@Injectable()
export class ScopeInterceptor implements NestInterceptor {
  constructor(private readonly scopeService: ScopeService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.id) {
      request.scope = await this.scopeService.getUserScope(user.id);
    }

    return next.handle();
  }
}
