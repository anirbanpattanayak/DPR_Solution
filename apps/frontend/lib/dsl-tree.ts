import type { UiTreeNode } from "@/store/policy-builder";

const COMPARISON_OPS = new Set(["eq", "ne", "gt", "lt", "gte", "lte"]);

let counter = 0;
function genId(): string {
  return `node-${Date.now()}-${(counter++).toString(36)}`;
}

/**
 * Convert engine DSL → UI tree (client-side mirror of backend converter).
 * DSL: { "and": [{ "eq": ["resource.status", "draft"] }] }
 * Tree: { id, type: "operator", operator: "and", children: [...] }
 */
export function dslToTree(dsl: Record<string, unknown>): UiTreeNode {
  if (dsl.and && Array.isArray(dsl.and)) {
    return { id: genId(), type: "operator", operator: "and", children: (dsl.and as Record<string, unknown>[]).map(dslToTree) };
  }
  if (dsl.or && Array.isArray(dsl.or)) {
    return { id: genId(), type: "operator", operator: "or", children: (dsl.or as Record<string, unknown>[]).map(dslToTree) };
  }
  if (dsl.not && typeof dsl.not === "object") {
    return { id: genId(), type: "operator", operator: "not", children: [dslToTree(dsl.not as Record<string, unknown>)] };
  }

  for (const op of COMPARISON_OPS) {
    const pair = dsl[op];
    if (Array.isArray(pair) && pair.length === 2) {
      return { id: genId(), type: "comparison", operator: op, field: pair[0] as string, value: pair[1] };
    }
  }

  return { id: genId(), type: "comparison", operator: "eq", field: "", value: "" };
}

/**
 * Convert UI tree → engine DSL (for API submission).
 */
export function treeToDsl(tree: UiTreeNode): Record<string, unknown> {
  if (tree.type === "operator") {
    const children = (tree.children ?? []).map(treeToDsl);
    if (tree.operator === "and") return { and: children };
    if (tree.operator === "or") return { or: children };
    if (tree.operator === "not" && children.length > 0) return { not: children[0] };
  }
  const op = tree.operator ?? "eq";
  return { [op]: [tree.field ?? "", tree.value ?? ""] };
}

/**
 * Normalize tree before sending to backend:
 * - Trim string values
 * - Remove empty optional fields (label, description)
 * - Ensure every node has id, type, and valid operator
 */
export function normalizeTree(tree: UiTreeNode): UiTreeNode {
  const normalized: UiTreeNode = {
    id: tree.id,
    type: tree.type,
    operator: tree.operator ?? (tree.type === "operator" ? "and" : "eq"),
  };

  if (tree.type === "comparison") {
    normalized.field = typeof tree.field === "string" ? tree.field.trim() : "";
    normalized.value = typeof tree.value === "string" ? tree.value.trim() : tree.value;
  }

  if (tree.children && tree.children.length > 0) {
    normalized.children = tree.children.map(normalizeTree);
  } else if (tree.type === "operator") {
    normalized.children = [];
  }

  // Preserve non-empty UI metadata
  if (tree.label?.trim()) normalized.label = tree.label.trim();
  if (tree.description?.trim()) normalized.description = tree.description.trim();

  return normalized;
}

/**
 * Validate tree structure — returns list of issues (empty = valid).
 */
export function validateTree(tree: UiTreeNode): string[] {
  const issues: string[] = [];

  function walk(node: UiTreeNode) {
    if (!node.id) issues.push("Node missing id");
    if (!node.type) issues.push(`Node ${node.id}: missing type`);
    if (!node.operator) issues.push(`Node ${node.id}: missing operator`);

    if (node.type === "comparison") {
      if (!node.field) issues.push(`Node ${node.id}: comparison missing field`);
    }

    (node.children ?? []).forEach(walk);
  }

  walk(tree);
  return issues;
}
