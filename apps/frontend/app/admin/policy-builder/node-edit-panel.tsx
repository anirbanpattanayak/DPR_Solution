"use client";

import { usePolicyBuilderStore, type UiTreeNode } from "@/store/policy-builder";

const LOGICAL_OPS = ["and", "or", "not"];
const COMPARISON_OPS = ["eq", "ne", "gt", "lt", "gte", "lte"];

const FIELD_GROUPS = {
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

export function NodeEditPanel() {
  const { tree, selectedNodeId, updateNode } = usePolicyBuilderStore();
  const node = selectedNodeId ? findNode(tree, selectedNodeId) : null;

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
            onChange={(e) => updateNode(node.id, { operator: e.target.value })}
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
              onChange={(e) => updateNode(node.id, { operator: e.target.value })}
              className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
            >
              {COMPARISON_OPS.map((op) => <option key={op} value={op}>{op}</option>)}
            </select>
          </label>

          <label className="block text-xs text-ink/60">
            Field
            <select
              value={node.field ?? ""}
              onChange={(e) => updateNode(node.id, { field: e.target.value })}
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
              onChange={(e) => {
                const v = e.target.value;
                let parsed: string | number | boolean = v;
                if (v === "true") parsed = true;
                else if (v === "false") parsed = false;
                else if (v !== "" && !isNaN(Number(v))) parsed = Number(v);
                updateNode(node.id, { value: parsed });
              }}
              className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs"
              placeholder="Value (string, number, or boolean)"
            />
          </label>
        </>
      )}
    </div>
  );
}
