"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

import { usePolicyBuilderStore } from "@/store/policy-builder";
import { policyService } from "@/services";
import { normalizeTree } from "@/lib/dsl-tree";
import { useToastStore } from "@/components/ui/toast";
import { Spinner } from "@/components/ui/spinner";
import { MetadataForm } from "./metadata-form";
import { BuilderToolbar } from "./builder-toolbar";
import type { UiTreeNode } from "@/types";

const BuilderCanvas = dynamic(
  () => import("./builder-canvas").then((m) => ({ default: m.BuilderCanvas })),
  { loading: () => <div className="flex-1 flex items-center justify-center"><Spinner className="h-6 w-6 text-accent" /></div> }
);
const NodeEditPanel = dynamic(
  () => import("./node-edit-panel").then((m) => ({ default: m.NodeEditPanel })),
  { ssr: false }
);
const PolicyPreviewPanel = dynamic(
  () => import("./preview-panel").then((m) => ({ default: m.PolicyPreviewPanel })),
  { ssr: false }
);

function generateId(): string {
  return `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function PolicyBuilderPage() {
  const params = useSearchParams();
  const editId = params.get("id");
  const store = usePolicyBuilderStore();
  const toast = useToastStore();
  const [saving, setSaving] = useState(false);
  const fetchedRef = useRef<string | null>(null);

  useEffect(() => {
    if (fetchedRef.current === (editId ?? "new")) return;
    fetchedRef.current = editId ?? "new";

    if (editId) {
      policyService.getUi(editId)
        .then((data) => {
          store.setTree(data.tree);
          store.setMetadata({ policyId: editId, name: data.name ?? "", module: data.module, action: data.action, effect: data.effect, category: data.category ?? "", tags: data.tags ?? [] });
        })
        .catch((e: Error) => toast.add(e.message, "error"));
    } else {
      store.reset();
      store.setTree({ id: generateId(), type: "operator", operator: "and", children: [] });
    }
  }, [editId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = useCallback(async () => {
    const { tree, name, module, action, policyId, effect, category, tags } = usePolicyBuilderStore.getState();
    if (!tree || !name || !module || !action) {
      toast.add("Fill in name, module, and action", "error");
      return;
    }
    const normalizedTree = normalizeTree(tree);
    setSaving(true);
    try {
      if (policyId) {
        await policyService.updateUi(policyId, { name: name.trim(), tree: normalizedTree, effect, category: category.trim(), tags });
      } else {
        await policyService.createUi({ name: name.trim(), module: module.trim(), action: action.trim(), effect, category: category.trim(), tags, tree: normalizedTree });
      }
      toast.add("Policy saved!", "success");
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }, [toast]);

  const selectedNodeId = usePolicyBuilderStore((s) => s.selectedNodeId);
  const policyId = usePolicyBuilderStore((s) => s.policyId);

  return (
    <div className="flex h-[calc(100vh-3rem)] gap-4">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-ink">{policyId ? "Edit Policy" : "New Policy"}</h2>
          <button onClick={handleSave} disabled={saving} className="px-4 py-1.5 bg-accent text-white rounded-md text-sm font-medium disabled:opacity-50">
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
        <MetadataForm />
        <BuilderToolbar />
        <BuilderCanvas selectedNodeId={selectedNodeId} />
      </div>
      <div className="w-72 flex flex-col gap-4 overflow-auto">
        <NodeEditPanel />
        <PolicyPreviewPanel />
      </div>
    </div>
  );
}
