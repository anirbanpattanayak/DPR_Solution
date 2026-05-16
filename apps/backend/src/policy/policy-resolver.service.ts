import { ForbiddenException, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service';
import { RedisCacheService } from '../redis/redis-cache.service';
import type { PolicyRecord } from '../prisma/prisma.types';
import { PolicyEngineService } from './policy-engine.service';
import { PolicyDslEngine, type DslNode, type DslTraceNode } from './policy-dsl.engine';
import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';
import type { PolicyResolutionTrace, PolicyTraceEntry } from './interfaces/policy-trace.interface';

const POLICY_CACHE_PREFIX = 'policy';

/**
 * Resolves and evaluates ABAC policies with IAM-level logic:
 * - Sorted by priority DESC
 * - DENY overrides ALLOW
 * - Default = deny (if policies exist but none match)
 * - Redis-backed distributed cache
 * - Supports both string conditions and DSL (DSL takes priority)
 * - Tenant-aware policy resolution
 */
@Injectable()
export class PolicyResolverService implements OnModuleDestroy {
  private readonly logger = new Logger(PolicyResolverService.name);
  private readonly ttlSeconds: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: PolicyEngineService,
    private readonly dslEngine: PolicyDslEngine,
    private readonly config: ConfigService,
    private readonly redis: RedisCacheService,
  ) {
    this.ttlSeconds = this.config.get<number>('POLICY_CACHE_TTL', 300);
  }

  onModuleDestroy() { /* handled by Redis TTL */ }

  async getPolicies(module: string, action: string, tenantId?: string): Promise<PolicyRecord[]> {
    const key = tenantId
      ? `tenant:${tenantId}:${POLICY_CACHE_PREFIX}:${module}:${action}`
      : `${POLICY_CACHE_PREFIX}:${module}:${action}`;

    const cached = await this.redis.get<PolicyRecord[]>(key);
    if (cached) return cached;

    const where: Record<string, unknown> = { module, action, isActive: true };
    if (tenantId) where.tenantId = tenantId;

    const policies = await this.prisma.prisma.policy.findMany({
      where,
      orderBy: { priority: 'desc' },
    }) as unknown as PolicyRecord[];

    await this.redis.set(key, policies, this.ttlSeconds);
    return policies;
  }

  /**
   * Evaluate a single policy condition.
   * STRICT: If conditionDsl exists, ONLY use DSL engine. Never mix.
   */
  private evaluateCondition(policy: PolicyRecord, context: PolicyEvaluationContext): boolean {
    if (policy.conditionDsl) {
      return this.dslEngine.evaluate(policy.conditionDsl as DslNode, context);
    }
    // Fallback: legacy string condition (only when no DSL exists)
    return this.engine.evaluate(policy.condition, context);
  }

  /**
   * Evaluate policies with IAM precedence:
   * 1. DENY that matches → immediately reject
   * 2. ALLOW that matches → grant access
   * 3. No policies → allow (RBAC-only)
   * 4. Policies exist but none match → deny
   */
  async evaluatePolicies(
    permission: string,
    context: PolicyEvaluationContext,
    tenantId?: string,
  ): Promise<boolean> {
    const [module, action] = permission.split('.');
    if (!module || !action) return true;

    const policies = await this.getPolicies(module, action, tenantId);
    if (policies.length === 0) return true;

    let hasMatch = false;

    for (const policy of policies) {
      const conditionMet = this.evaluateCondition(policy, context);

      if (conditionMet && policy.effect === 'DENY') {
        return false;
      }
      if (conditionMet && policy.effect === 'ALLOW') {
        hasMatch = true;
      }
    }

    const hasAllowPolicies = policies.some((p) => p.effect === 'ALLOW');
    if (hasAllowPolicies && !hasMatch) return false;

    return true;
  }

  async assertPolicies(
    permission: string,
    context: PolicyEvaluationContext,
    tenantId?: string,
  ): Promise<void> {
    const allowed = await this.evaluatePolicies(permission, context, tenantId);
    if (!allowed) {
      throw new ForbiddenException('Access denied by policy');
    }
  }

  invalidateCache(tenantId?: string): void {
    const pattern = tenantId
      ? `tenant:${tenantId}:${POLICY_CACHE_PREFIX}:*`
      : `${POLICY_CACHE_PREFIX}:*`;
    this.redis.invalidatePattern(pattern).catch(() => {});
  }

  /**
   * Evaluate policies with full trace — debug layer.
   */
  async evaluatePoliciesWithTrace(
    permission: string,
    context: PolicyEvaluationContext,
    tenantId?: string,
  ): Promise<PolicyResolutionTrace> {
    const [module, action] = permission.split('.');
    if (!module || !action) {
      return { finalDecision: 'ALLOW', summary: 'No valid permission format', evaluatedPolicies: [] };
    }

    const policies = await this.getPolicies(module, action, tenantId);
    if (policies.length === 0) {
      return { finalDecision: 'ALLOW', summary: 'No ABAC policies — RBAC-only', evaluatedPolicies: [] };
    }

    const evaluatedPolicies: PolicyTraceEntry[] = [];
    let finalDecision: 'ALLOW' | 'DENY' = 'DENY';
    let summary = 'No ALLOW policy matched';
    let hasAllowMatch = false;

    for (const policy of policies) {
      let result: boolean;
      let steps: { expression: string; left: string; right: string; operator: string; result: boolean }[] = [];
      let dslTrace: DslTraceNode | undefined;

      if (policy.conditionDsl) {
        dslTrace = this.dslEngine.evaluateWithTrace(policy.conditionDsl as DslNode, context);
        result = dslTrace.result;
      } else {
        const trace = this.engine.evaluateWithTrace(policy.condition, context);
        result = trace.result;
        steps = trace.steps;
      }

      const reason = result
        ? `Condition met: ${policy.conditionDsl ? 'DSL' : `"${policy.condition}"`}`
        : `Condition not met: ${policy.conditionDsl ? 'DSL' : `"${policy.condition}"`}`;

      evaluatedPolicies.push({
        policyId: policy.id,
        condition: policy.conditionDsl ? JSON.stringify(policy.conditionDsl) : policy.condition,
        effect: policy.effect,
        priority: policy.priority,
        result,
        reason,
        steps,
        ...(dslTrace ? { dslTrace } : {}),
      });

      if (result && policy.effect === 'DENY') {
        finalDecision = 'DENY';
        summary = `Denied by policy: ${policy.description ?? policy.id}`;
        break;
      }
      if (result && policy.effect === 'ALLOW') {
        hasAllowMatch = true;
      }
    }

    if (hasAllowMatch && finalDecision !== 'DENY') {
      finalDecision = 'ALLOW';
      summary = 'Access granted by matching ALLOW policy';
    }

    const hasAllowPolicies = policies.some((p) => p.effect === 'ALLOW');
    if (hasAllowPolicies && !hasAllowMatch && finalDecision !== 'DENY') {
      finalDecision = 'DENY';
      summary = 'No ALLOW policy matched';
    }

    if (!hasAllowPolicies && finalDecision !== 'DENY') {
      finalDecision = 'ALLOW';
      summary = 'No ALLOW policies defined — default allow';
    }

    return { finalDecision, summary, evaluatedPolicies };
  }
}
