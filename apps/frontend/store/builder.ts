import { create } from "zustand";
import type { UiTreeNode } from "@/types";

export interface BuilderState {
  tree: UiTreeNode | null;
  selectedNodeId: string | null;
  policyId: string | null;
  name: string;
  module: string;
  action: string;
  effect: "ALLOW" | "DENY";
  category: string;
  tags: string[];
  previewResult: { decision: string; explanation: string[] } | null;
  // Actions
  setTree: (tree: UiTreeNode | null) => void;
  selectNode: (id: string | null) => void;
  updateNode: (id: string, updates: Partial<UiTreeNode>) => void;
  addChild: (parentId: string, node: UiTreeNode) => void;
  removeNode: (id: string) => void;
  setMetadata: (meta: Partial<Pick<BuilderState, "policyId" | "name" | "module" | "action" | "effect" | "category" | "tags">>) => void;
  setPreviewResult: (result: BuilderState["previewResult"]) => void;
  reset: () => void;
}

const INITIAL: Omit<BuilderState, "setTree" | "selectNode" | "updateNode" | "addChild" | "removeNode" | "setMetadata" | "setPreviewResult" | "reset"> = {
  tree: null,
  selectedNodeId: null,
  policyId: null,
  name: "",
  module: "",
  action: "",
  effect: "ALLOW",
  category: "",
  tags: [],
  previewResult: null,
};

function updateInTree(tree: UiTreeNode, id: string, updates: Partial<UiTreeNode>): UiTreeNode {
  if (tree.id === id) return { ...tree, ...updates };
  if (!tree.children) return tree;
  return { ...tree, children: tree.children.map((c) => updateInTree(c, id, updates)) };
}

function addToTree(tree: UiTreeNode, parentId: string, node: UiTreeNode): UiTreeNode {
  if (tree.id === parentId) return { ...tree, children: [...(tree.children ?? []), node] };
  if (!tree.children) return tree;
  return { ...tree, children: tree.children.map((c) => addToTree(c, parentId, node)) };
}

function removeFromTree(tree: UiTreeNode, id: string): UiTreeNode | null {
  if (tree.id === id) return null;
  if (!tree.children) return tree;
  const filtered = tree.children.map((c) => removeFromTree(c, id)).filter((c): c is UiTreeNode => c !== null);
  return { ...tree, children: filtered };
}

function hasId(tree: UiTreeNode, id: string): boolean {
  if (tree.id === id) return true;
  return (tree.children ?? []).some((c) => hasId(c, id));
}

export const useBuilderStore = create<BuilderState>((set) => ({
  ...INITIAL,
  setTree: (tree) => set({ tree }),
  selectNode: (id) => set({ selectedNodeId: id }),
  updateNode: (id, updates) =>
    set((s) => ({ tree: s.tree ? updateInTree(s.tree, id, updates) : null })),
  addChild: (parentId, node) =>
    set((s) => {
      if (!s.tree || hasId(s.tree, node.id)) return {};
      return { tree: addToTree(s.tree, parentId, node) };
    }),
  removeNode: (id) =>
    set((s) => {
      if (!s.tree || s.tree.id === id) return {};
      return {
        tree: removeFromTree(s.tree, id),
        selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
      };
    }),
  setMetadata: (meta) => set(meta),
  setPreviewResult: (previewResult) => set({ previewResult }),
  reset: () => set(INITIAL),
}));
