import { create } from "zustand";

export interface UiTreeNode {
  id: string;
  type: "operator" | "comparison";
  operator?: string;
  field?: string;
  value?: unknown;
  children?: UiTreeNode[];
}

export interface PolicyBuilderState {
  // Tree state
  tree: UiTreeNode | null;
  selectedNodeId: string | null;
  // Policy metadata
  policyId: string | null;
  name: string;
  module: string;
  action: string;
  effect: "ALLOW" | "DENY";
  category: string;
  tags: string[];
  // Preview
  previewResult: { decision: string; explanation: string[] } | null;
  // Actions
  setTree: (tree: UiTreeNode | null) => void;
  selectNode: (id: string | null) => void;
  updateNode: (id: string, updates: Partial<UiTreeNode>) => void;
  addChild: (parentId: string, node: UiTreeNode) => void;
  removeNode: (id: string) => void;
  setMetadata: (meta: Partial<Pick<PolicyBuilderState, "policyId" | "name" | "module" | "action" | "effect" | "category" | "tags">>) => void;
  setPreviewResult: (result: PolicyBuilderState["previewResult"]) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  tree: null,
  selectedNodeId: null,
  policyId: null,
  name: "",
  module: "",
  action: "",
  effect: "ALLOW" as const,
  category: "",
  tags: [] as string[],
  previewResult: null,
};

function updateNodeInTree(tree: UiTreeNode, id: string, updates: Partial<UiTreeNode>): UiTreeNode {
  if (tree.id === id) return { ...tree, ...updates };
  if (!tree.children) return tree;
  return { ...tree, children: tree.children.map((c) => updateNodeInTree(c, id, updates)) };
}

function addChildToTree(tree: UiTreeNode, parentId: string, node: UiTreeNode): UiTreeNode {
  if (tree.id === parentId) {
    return { ...tree, children: [...(tree.children ?? []), node] };
  }
  if (!tree.children) return tree;
  return { ...tree, children: tree.children.map((c) => addChildToTree(c, parentId, node)) };
}

function removeNodeFromTree(tree: UiTreeNode, id: string): UiTreeNode | null {
  if (tree.id === id) return null;
  if (!tree.children) return tree;
  const filtered = tree.children.map((c) => removeNodeFromTree(c, id)).filter(Boolean) as UiTreeNode[];
  return { ...tree, children: filtered };
}

export const usePolicyBuilderStore = create<PolicyBuilderState>((set) => ({
  ...INITIAL_STATE,
  setTree: (tree) => set({ tree }),
  selectNode: (id) => set({ selectedNodeId: id }),
  updateNode: (id, updates) =>
    set((s) => ({ tree: s.tree ? updateNodeInTree(s.tree, id, updates) : null })),
  addChild: (parentId, node) =>
    set((s) => ({ tree: s.tree ? addChildToTree(s.tree, parentId, node) : null })),
  removeNode: (id) =>
    set((s) => ({ tree: s.tree ? removeNodeFromTree(s.tree, id) : null, selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId })),
  setMetadata: (meta) => set(meta),
  setPreviewResult: (previewResult) => set({ previewResult }),
  reset: () => set(INITIAL_STATE),
}));
