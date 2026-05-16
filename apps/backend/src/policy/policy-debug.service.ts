import { Injectable } from '@nestjs/common';

import { PolicyResolverService } from './policy-resolver.service';
import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';
import type { PolicyTraceEntry, SimulationResult } from './interfaces/policy-trace.interface';

export interface SimulateAccessInput {
  user: { id: string; role: string; companyId: string | null };
  resource: Record<string, unknown>;
  permission: string;
}

const MAX_POLICIES_RETURNED = 25;
const MAX_STRING_LENGTH = 120;

/**
 * Policy Debug Service — simulation layer.
 * Uses real policies but simulated context (no DB enforcement).
 * Sanitizes output to prevent sensitive data exposure.
 */
@Injectable()
export class PolicyDebugService {
  constructor(private readonly resolver: PolicyResolverService) {}

  async simulateAccess(input: SimulateAccessInput): Promise<SimulationResult> {
    const context: PolicyEvaluationContext = {
      user: input.user,
      resource: input.resource,
    };

    const trace = await this.resolver.evaluatePoliciesWithTrace(input.permission, context);

    const matchedPolicies = trace.evaluatedPolicies.filter((p) => p.result);
    const failedPolicies = trace.evaluatedPolicies.filter((p) => !p.result);

    return {
      permission: input.permission,
      decision: trace.finalDecision,
      summary: trace.summary,
      policiesEvaluated: trace.evaluatedPolicies.length,
      matchedPolicies: matchedPolicies.slice(0, MAX_POLICIES_RETURNED).map(this.sanitizeEntry),
      failedPolicies: failedPolicies.slice(0, MAX_POLICIES_RETURNED).map(this.sanitizeEntry),
    };
  }

  private sanitizeEntry = (entry: PolicyTraceEntry): PolicyTraceEntry => ({
    ...entry,
    policyId: this.maskId(entry.policyId),
    reason: this.truncate(entry.reason),
    steps: entry.steps.map((s) => ({
      ...s,
      left: this.maskValue(s.left),
      right: this.maskValue(s.right),
    })),
  });

  private maskId(id: string): string {
    return id.length > 8 ? `${id.slice(0, 8)}...` : id;
  }

  private maskValue(val: string): string {
    // Mask UUIDs (keep first 8 chars)
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(val)) return `${val.slice(0, 8)}...`;
    return this.truncate(val);
  }

  private truncate(str: string): string {
    return str.length > MAX_STRING_LENGTH ? `${str.slice(0, MAX_STRING_LENGTH)}…` : str;
  }
}
