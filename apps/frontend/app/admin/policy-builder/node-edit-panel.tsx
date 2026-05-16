"use client";

import { memo, useCallback } from "react";
import { usePolicyBuilderStore, type UiTreeNode } from "@/store/policy-builder";
import { parseTypedValue, sanitizeFieldPath } from "@/lib/sanitize";

const LOGICAL_OPS = ["and", "or", "not"] as const;
const COMPARISON_OPS = ["eq", "ne", "gt", "lt", "gte", "lte"] as const;

const FIELD_GROUPS: Record<string, string[]> = {
  user: ["id", "role", "companyId"],
  resource: ["status", "createdBy", "projectId", "sectionId", "chainage", "date"],
};

function findNode(tree: UiTreeNode | null, id: string): UiTreeNode | null {
  if (!tree) return null;
  if (tree.id === id) return tree;
  for (const child of tree.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

function NodeEditPanelInner() {
  const tree = usePolicyBuilderStore((s) => s.tree);
  const selectedNodeId = usePolicyBuilderStore((s) => s.selectedNodeId);
  const updateNode = usePolicyBuilderStore((s) => s.updateNode);

  const node = selectedNodeId ? findNode(tree, selectedNodeId) : null;

  const handleOperatorChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!selectedNodeId) return;
    updateNode(selectedNodeId, { operator: e.target.value });
  }, [selectedNodeId, updateNode]);

  const handleFieldChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!selectedNodeId) return;
    updateNode(selectedNodeId, { field: sanitizeFieldPath(e.target.value) });
  }, [selectedNodeId, updateNode]);

  const handleValueChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedNodeId) return;
    const parsed = parseTypedValue(e.target.value);
    updateNode(selectedNodeId, { value: parsed });
  }, [selectedNodeId, updateNode]);

  if (!node) {
    return (
      <div className="bg-white border border-line rounded-lg p-4">
        <p className="text-xs text-ink/50">Select a node to edit</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-line rounded-lg p-4 space-y-3">
      <h3 className="font-bold text-sm text-ink">Edit Node</h3>
      <p className="text-xs text-ink/40 font-mono">{node.id.slice(0, 12)}...</p>

      {node.type === "operator" && (
        <label className="block text-xs text-ink/60">
          Operator
          <select
            value={node.operator ?? "and"}
            onChange={handleOperatorChange}
            className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
          >
            {LOGICAL_OPS.map((op) => <option key={op} value={op}>{op.toUpperCase()}</option>)}
          </select>
        </label>
      )}

      {node.type === "comparison" && (
        <>
          <label className="block text-xs text-ink/60">
            Operator
            <select
              value={node.operator ?? "eq"}
              onChange={handleOperatorChange}
              className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
            >
              {COMPARISON_OPS.map((op) => <option key={op} value={op}>{op}</option>)}
            </select>
          </label>

          <label className="block text-xs text-ink/60">
            Field
            <select
              value={node.field ?? ""}
              onChange={handleFieldChange}
              className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
            >
              <option value="">Select field...</option>
              {Object.entries(FIELD_GROUPS).map(([group, fields]) => (
                <optgroup key={group} label={group}>
                  {fields.map((f) => <option key={`${group}.${f}`} value={`${group}.${f}`}>{group}.{f}</option>)}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="block text-xs text-ink/60">
            Value
            <input
              value={String(node.value ?? "")}
              onChange={handleValueChange}
              className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
              placeholder="string, number, or boolean"
            />
          </label>

          <p className="text-[10px] text-ink/30">
            Type: {typeof node.value === "boolean" ? "boolean" : typeof node.value === "number" ? "number" : "string"}
          </p>
        </>
      )}
    </div>
  );
}

export const NodeEditPanel = memo(NodeEditPanelInner);
