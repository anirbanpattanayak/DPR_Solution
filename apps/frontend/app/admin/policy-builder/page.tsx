"use client";

import { useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { usePolicyBuilderStore, type UiTreeNode } from "@/store/policy-builder";
import { adminApi, type ApiResponse } from "@/lib/admin-api";
import { useToastStore } from "@/components/ui/toast";
import { PolicyPreviewPanel } from "./preview-panel";
import { NodeEditPanel } from "./node-edit-panel";

const OPERATORS = ["and", "or", "not"];

function treeToFlow(tree: UiTreeNode, x = 0, y = 0, nodes: Node[] = [], edges: Edge[] = []): { nodes: Node[]; edges: Edge[] } {
  const label = tree.type === "operator"
    ? (tree.operator ?? "and").toUpperCase()
    : `${tree.field} ${tree.operator} ${JSON.stringify(tree.value)}`;

  nodes.push({
    id: tree.id,
    position: { x, y },
    data: { label },
    style: tree.type === "operator"
      ? { background: "#dbeafe", border: "1px solid #2563eb", borderRadius: 8, padding: 8, fontSize: 12, fontWeight: 600 }
      : { background: "#f0fdf4", border: "1px solid #16a34a", borderRadius: 8, padding: 8, fontSize: 11 },
  });

  tree.children?.forEach((child, i) => {
    edges.push({ id: `${tree.id}-${child.id}`, source: tree.id, target: child.id });
    treeToFlow(child, x + i * 220 - ((tree.children!.length - 1) * 110), y + 120, nodes, edges);
  });

  return { nodes, edges };
}

function generateId(): string {
  return `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function PolicyBuilderPage() {
  const params = useSearchParams();
  const editId = params.get("id");
  const store = usePolicyBuilderStore();
  const toast = useToastStore();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    if (editId) {
      adminApi<ApiResponse<{ tree: UiTreeNode; name: string; module: string; action: string; effect: "ALLOW" | "DENY"; category: string; tags: string[] }>>(`/v1/admin/policies/${editId}/ui`)
        .then((r) => {
          store.setTree(r.data.tree);
          store.setMetadata({ policyId: editId, name: r.data.name, module: r.data.module, action: r.data.action, effect: r.data.effect, category: r.data.category ?? "", tags: r.data.tags ?? [] });
        })
        .catch((e: Error) => toast.add(e.message, "error"));
    } else {
      store.reset();
      store.setTree({ id: generateId(), type: "operator", operator: "and", children: [] });
    }
  }, [editId]);

  // Sync tree → React Flow nodes (re-renders on any tree change)
  useEffect(() => {
    if (store.tree) {
      const { nodes: n, edges: e } = treeToFlow(store.tree);
      setNodes(n);
      setEdges(e);
    } else {
      setNodes([]);
      setEdges([]);
    }
  }, [store.tree, setNodes, setEdges]);

  const addOperator = useCallback((op: string) => {
    const parentId = store.selectedNodeId ?? store.tree?.id;
    if (!parentId) return;
    store.addChild(parentId, { id: generateId(), type: "operator", operator: op, children: [] });
  }, [store]);

  const addCondition = useCallback(() => {
    const parentId = store.selectedNodeId ?? store.tree?.id;
    if (!parentId) return;
    store.addChild(parentId, { id: generateId(), type: "comparison", operator: "eq", field: "user.role", value: "ADMIN" });
  }, [store]);

  const handleSave = async () => {
    if (!store.tree || !store.name || !store.module || !store.action) {
      toast.add("Fill in name, module, and action", "error");
      return;
    }
    try {
      if (store.policyId) {
        await adminApi(`/v1/admin/policies/${store.policyId}/ui`, { method: "PATCH", body: { name: store.name, tree: store.tree, effect: store.effect, category: store.category, tags: store.tags } });
      } else {
        await adminApi("/v1/admin/policies/ui", { body: { name: store.name, module: store.module, action: store.action, effect: store.effect, category: store.category, tags: store.tags, tree: store.tree } });
      }
      toast.add("Policy saved!", "success");
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Save failed", "error");
    }
  };

  return (
    <div className="flex h-[calc(100vh-3rem)] gap-4">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-ink">{store.policyId ? "Edit Policy" : "New Policy"}</h2>
          <button onClick={handleSave} className="px-4 py-1.5 bg-accent text-white rounded-md text-sm font-medium">Save</button>
        </div>

        <div className="flex gap-2 mb-3 flex-wrap">
          <input placeholder="Name" value={store.name} onChange={(e) => store.setMetadata({ name: e.target.value })} className="border border-line rounded px-2 py-1 text-sm w-40" />
          <input placeholder="Module" value={store.module} onChange={(e) => store.setMetadata({ module: e.target.value })} className="border border-line rounded px-2 py-1 text-sm w-28" disabled={!!store.policyId} />
          <input placeholder="Action" value={store.action} onChange={(e) => store.setMetadata({ action: e.target.value })} className="border border-line rounded px-2 py-1 text-sm w-28" disabled={!!store.policyId} />
          <select value={store.effect} onChange={(e) => store.setMetadata({ effect: e.target.value as "ALLOW" | "DENY" })} className="border border-line rounded px-2 py-1 text-sm">
            <option value="ALLOW">ALLOW</option>
            <option value="DENY">DENY</option>
          </select>
          <input placeholder="Category" value={store.category} onChange={(e) => store.setMetadata({ category: e.target.value })} className="border border-line rounded px-2 py-1 text-sm w-28" />
        </div>

        <div className="flex gap-2 mb-3">
          {OPERATORS.map((op) => (
            <button key={op} onClick={() => addOperator(op)} className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium hover:bg-blue-200">+ {op.toUpperCase()}</button>
          ))}
          <button onClick={addCondition} className="px-3 py-1 bg-green-100 text-green-700 rounded text-xs font-medium hover:bg-green-200">+ Condition</button>
          {store.selectedNodeId && store.selectedNodeId !== store.tree?.id && (
            <button onClick={() => store.removeNode(store.selectedNodeId!)} className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs font-medium hover:bg-red-200">Remove</button>
          )}
        </div>

        <div className="flex-1 border border-line rounded-lg overflow-hidden bg-white">
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onNodeClick={(_, node) => store.selectNode(node.id)} onPaneClick={() => store.selectNode(null)} fitView>
            <Background />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* Right panels */}
      <div className="w-72 flex flex-col gap-4 overflow-auto">
        <NodeEditPanel />
        <PolicyPreviewPanel />
      </div>
    </div>
  );
}
