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
