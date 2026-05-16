import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';

import type { PolicyResourceContext } from './interfaces/policy-context.interface';

/**
 * Interceptor that extracts resource context from request body/params.
 * Attaches request.resource for policy evaluation.
 *
 * Resource context is built from:
 * - Request body (for POST/PUT/PATCH)
 * - Route params (for resource ID)
 * - Query params (for filtering context)
 */
@Injectable()
export class ResourceContextInterceptor implements NestInterceptor {
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();

    const resource: PolicyResourceContext = {
      ...this.extractFromBody(request.body),
      ...this.extractFromParams(request.params),
    };

    request.resource = resource;
    return next.handle();
  }

  private extractFromBody(body: Record<string, unknown> | undefined): PolicyResourceContext {
    if (!body) return {};
    return {
      id: body.id as string | undefined,
      status: body.status as string | undefined,
      createdBy: body.createdBy as string | undefined,
      projectId: body.projectId as string | undefined,
      sectionId: body.sectionId as string | undefined,
      date: body.date as string | undefined,
      chainage: body.chainage as number | undefined,
    };
  }

  private extractFromParams(params: Record<string, string> | undefined): PolicyResourceContext {
    if (!params) return {};
    return { id: params.id };
  }
}
