"use client";

import { memo, useCallback, useEffect } from "react";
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

function treeToFlow(
  tree: UiTreeNode,
  x = 0,
  y = 0,
  nodes: Node[] = [],
  edges: Edge[] = []
): { nodes: Node[]; edges: Edge[] } {
  const label =
    tree.type === "operator"
      ? (tree.operator ?? "and").toUpperCase()
      : `${tree.field} ${tree.operator} ${JSON.stringify(tree.value)}`;

  nodes.push({
    id: tree.id,
    position: { x, y },
    data: { label },
    style:
      tree.type === "operator"
        ? { background: "#dbeafe", border: "1px solid #2563eb", borderRadius: 8, padding: 8, fontSize: 12, fontWeight: 600 }
        : { background: "#f0fdf4", border: "1px solid #16a34a", borderRadius: 8, padding: 8, fontSize: 11 },
  });

  tree.children?.forEach((child, i) => {
    edges.push({ id: `${tree.id}-${child.id}`, source: tree.id, target: child.id });
    treeToFlow(child, x + i * 220 - ((tree.children!.length - 1) * 110), y + 120, nodes, edges);
  });

  return { nodes, edges };
}

interface BuilderCanvasProps {
  selectedNodeId: string | null;
}

function BuilderCanvasInner({ selectedNodeId }: BuilderCanvasProps) {
  const tree = usePolicyBuilderStore((s) => s.tree);
  const selectNode = usePolicyBuilderStore((s) => s.selectNode);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    if (tree) {
      const { nodes: n, edges: e } = treeToFlow(tree);
      // Highlight selected node
      const highlighted = n.map((node) => ({
        ...node,
        style: {
          ...node.style,
          ...(node.id === selectedNodeId ? { boxShadow: "0 0 0 2px #2563eb", outline: "2px solid #2563eb" } : {}),
        },
      }));
      setNodes(highlighted);
      setEdges(e);
    } else {
      setNodes([]);
      setEdges([]);
    }
  }, [tree, selectedNodeId, setNodes, setEdges]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    selectNode(node.id);
  }, [selectNode]);

  const handlePaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  return (
    <div className="flex-1 border border-line rounded-lg overflow-hidden bg-white">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export const BuilderCanvas = memo(BuilderCanvasInner);
