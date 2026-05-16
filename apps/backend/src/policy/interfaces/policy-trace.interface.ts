export interface TraceStep {
  expression: string;
  left: string;
  right: string;
  operator: string;
  result: boolean;
}

export interface EvaluationTrace {
  result: boolean;
  steps: TraceStep[];
  error?: string;
}

export interface DslTraceNode {
  operator: string;
  result: boolean;
  expression?: string;
  left?: unknown;
  right?: unknown;
  children?: DslTraceNode[];
}

export interface PolicyTraceEntry {
  policyId: string;
  condition: string;
  effect: 'ALLOW' | 'DENY';
  priority: number;
  result: boolean;
  reason: string;
  steps: TraceStep[];
  dslTrace?: DslTraceNode;
}

export interface PolicyResolutionTrace {
  finalDecision: 'ALLOW' | 'DENY';
  summary: string;
  evaluatedPolicies: PolicyTraceEntry[];
}

export interface SimulationResult {
  permission: string;
  decision: 'ALLOW' | 'DENY';
  summary: string;
  policiesEvaluated: number;
  matchedPolicies: PolicyTraceEntry[];
  failedPolicies: PolicyTraceEntry[];
}
