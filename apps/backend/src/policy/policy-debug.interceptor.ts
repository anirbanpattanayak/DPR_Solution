import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, from, mergeMap } from 'rxjs';

import { PolicyResolverService } from './policy-resolver.service';
import { Reflector } from '@nestjs/core';
import { PERMISSION_KEY } from '../access-control/constants/permissions.constants';

const MAX_TRACE_POLICIES = 20;

/**
 * Interceptor that attaches policy trace to response when X-Debug-Policy header is present.
 * Only works for ADMIN users. Does NOT affect normal request flow.
 */
@Injectable()
export class PolicyDebugInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly resolver: PolicyResolverService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const debugHeader = request.headers['x-debug-policy'];

    if (!debugHeader || request.user?.role !== 'ADMIN') {
      return next.handle();
    }

    const permission = this.reflector.getAllAndOverride<string>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!permission || !request.user?.id) {
      return next.handle();
    }

    const user = request.user;
    const resource = request.resource ?? {};

    return next.handle().pipe(
      mergeMap((data) =>
        from(
          this.resolver.evaluatePoliciesWithTrace(permission, {
            user: { id: user.id, role: user.role ?? 'USER', companyId: user.companyId ?? null },
            resource,
          }).then((trace) => ({
            ...data,
            meta: {
              ...(data?.meta ?? {}),
              policyTrace: {
                decision: trace.finalDecision,
                summary: trace.summary,
                totalEvaluated: trace.evaluatedPolicies.length,
                details: trace.evaluatedPolicies.slice(0, MAX_TRACE_POLICIES).map((p) => ({
                  policy: this.maskId(p.policyId),
                  condition: p.condition,
                  effect: p.effect,
                  result: p.result,
                  reason: this.truncate(p.reason, 200),
                })),
              },
            },
          })),
        ),
      ),
    );
  }

  private maskId(id: string): string {
    if (id.length <= 8) return id;
    return `${id.slice(0, 8)}...`;
  }

  private truncate(str: string, max: number): string {
    return str.length > max ? `${str.slice(0, max)}…` : str;
  }
}
