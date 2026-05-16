import type { Effect } from "./api";

export interface Policy {
  id: string;
  name: string | null;
  module: string;
  action: string;
  effect: Effect;
  category: string | null;
  tags: string[];
  version: number;
  isActive: boolean;
  description: string | null;
}

export interface PolicyUiData {
  tree: UiTreeNode;
  name: string;
  module: string;
  action: string;
  effect: Effect;
  category: string;
  tags: string[];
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
  resource: { status: string; createdBy: string };
}

export interface PreviewResponse {
  result: boolean;
  decision: string;
  explanation: string[];
}

export interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  conditionDsl: Record<string, unknown>;
  module: string | null;
  action: string | null;
}
