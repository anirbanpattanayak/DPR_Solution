import type { Effect } from "./api";

export interface Policy {
  id: string;
  name: string | null;
  module: string;
  action: string;
  condition: string;
  conditionDsl: Record<string, unknown> | null;
  effect: Effect;
  priority: number;
  category: string | null;
  tags: string[];
  version: number;
  riskLevel: string | null;
  isActive: boolean;
  description: string | null;
  tenantId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyUiData {
  id: string;
  tree: UiTreeNode | null;
  name: string | null;
  description: string | null;
  module: string;
  action: string;
  effect: Effect;
  priority: number;
  category: string | null;
  tags: string[];
  version: number;
  rawDsl: Record<string, unknown> | null;
  condition: string;
  lastUpdated: string;
}

export interface UiTreeNode {
  id: string;
  type: "operator" | "comparison";
  operator?: string;
  field?: string;
  value?: unknown;
  children?: UiTreeNode[];
  label?: string;
  description?: string;
}

export interface PreviewContext {
  user: { id: string; role: string; companyId: string | null };
  resource: Record<string, unknown>;
}

export interface PreviewResponse {
  result: boolean;
  decision: string;
  tree: UiTreeNode | null;
  traceTree: TraceNode | null;
  explanation: string[];
}

export interface TraceNode {
  label: string;
  type: "operator" | "comparison";
  result: boolean;
  message?: string;
  children?: TraceNode[];
}

export interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  conditionDsl: Record<string, unknown>;
  module: string | null;
  action: string | null;
  tenantId: string | null;
  createdAt: string;
}
