import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSION_KEY } from '../access-control/constants/permissions.constants';
import { PolicyResolverService } from './policy-resolver.service';
import { ResourceLoaderService } from './resource-loader.service';
import { AuditService } from '../audit/audit.service';
import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';

/**
 * ABAC Policy Guard with audit logging.
 * Loads real resource from DB, evaluates policies, logs decision.
 */
@Injectable()
export class PolicyGuard implements CanActivate {
  private readonly logger = new Logger(PolicyGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly policyResolver: PolicyResolverService,
    private readonly resourceLoader: ResourceLoaderService,
    private readonly audit: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<string>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!permission) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Validate request context contract
    if (!user || typeof user.id !== 'string' || !user.id) {
      this.logger.warn(JSON.stringify({ event: 'context_invalid', module: 'policy', message: 'Missing or invalid user context' }));
      return true; // Defer to auth guard
    }

    const [module, action] = permission.split('.');
    if (!module || !action) {
      this.logger.warn(JSON.stringify({ event: 'permission_invalid', module: 'policy', message: `Invalid permission format: ${permission}` }));
      return true;
    }

    const resourceId = request.params?.id ?? request.body?.id;
    const requestResource = request.resource ?? {};

    const resource = await this.resourceLoader.loadResource(module, resourceId, requestResource, request);
    request.resource = resource;

    const evalContext: PolicyEvaluationContext = {
      user: { id: user.id, role: user.role ?? 'USER', companyId: user.companyId ?? null },
      resource,
    };

    const allowed = await this.policyResolver.evaluatePolicies(permission, evalContext);

    this.audit.log({
      userId: user.id,
      module,
      action,
      resourceId: resourceId ?? undefined,
      decision: allowed ? 'ALLOW' : 'DENY',
      reason: allowed ? undefined : 'Policy evaluation failed',
      ipAddress: request.ip ?? request.connection?.remoteAddress,
      userAgent: request.headers?.['user-agent'],
    });

    if (!allowed) {
      this.logger.warn(JSON.stringify({ event: 'access_denied', module, userId: user.id, message: `Policy denied: permission=${permission}` }));
      throw new ForbiddenException('Access denied by policy');
    }

    return true;
  }
}
