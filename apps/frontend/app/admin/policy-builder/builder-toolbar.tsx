"use client";

import { memo, useCallback } from "react";
import { usePolicyBuilderStore, type UiTreeNode } from "@/store/policy-builder";

const OPERATORS = ["and", "or", "not"] as const;

function generateId(): string {
  return `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function BuilderToolbarInner() {
  const selectedNodeId = usePolicyBuilderStore((s) => s.selectedNodeId);
  const treeId = usePolicyBuilderStore((s) => s.tree?.id ?? null);
  const addChild = usePolicyBuilderStore((s) => s.addChild);
  const removeNode = usePolicyBuilderStore((s) => s.removeNode);

  const addOperator = useCallback((op: string) => {
    const parentId = selectedNodeId ?? treeId;
    if (!parentId) return;
    const node: UiTreeNode = { id: generateId(), type: "operator", operator: op, children: [] };
    addChild(parentId, node);
  }, [selectedNodeId, treeId, addChild]);

  const addCondition = useCallback(() => {
    const parentId = selectedNodeId ?? treeId;
    if (!parentId) return;
    const node: UiTreeNode = { id: generateId(), type: "comparison", operator: "eq", field: "user.role", value: "ADMIN" };
    addChild(parentId, node);
  }, [selectedNodeId, treeId, addChild]);

  const handleRemove = useCallback(() => {
    if (selectedNodeId && selectedNodeId !== treeId) {
      removeNode(selectedNodeId);
    }
  }, [selectedNodeId, treeId, removeNode]);

  const canRemove = selectedNodeId && selectedNodeId !== treeId;

  return (
    <div className="flex gap-2 mb-3">
      {OPERATORS.map((op) => (
        <button
          key={op}
          onClick={() => addOperator(op)}
          className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium hover:bg-blue-200"
        >
          + {op.toUpperCase()}
        </button>
      ))}
      <button
        onClick={addCondition}
        className="px-3 py-1 bg-green-100 text-green-700 rounded text-xs font-medium hover:bg-green-200"
      >
        + Condition
      </button>
      {canRemove && (
        <button
          onClick={handleRemove}
          className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-medium hover:bg-red-200"
        >
          Remove
        </button>
      )}
    </div>
  );
}

export const BuilderToolbar = memo(BuilderToolbarInner);
