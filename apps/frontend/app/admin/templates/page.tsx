"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTemplates } from "@/hooks";
import { usePolicyBuilderStore } from "@/store/policy-builder";
import { dslToTree } from "@/lib/dsl-tree";
import { PageLoader, Spinner } from "@/components/ui/spinner";
import { PageHeader } from "@/components/ui/page-header";
import { useToastStore } from "@/components/ui/toast";
import type { Template } from "@/types";

export default function TemplatesPage() {
  const { templates, loading, create } = useTemplates();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  const store = usePolicyBuilderStore();
  const toast = useToastStore();

  const handleApply = useCallback((template: Template) => {
    store.reset();
    store.setTree(dslToTree(template.conditionDsl));
    if (template.module) store.setMetadata({ module: template.module });
    if (template.action) store.setMetadata({ action: template.action });
    router.push("/admin/policy-builder");
  }, [store, router]);

  const handleCreate = useCallback(async () => {
    if (!name) { toast.add("Template name is required", "error"); return; }
    if (!store.tree) { toast.add("Build a policy first to save as template", "error"); return; }
    setCreating(true);
    try {
      await create({ name, description, category, conditionDsl: store.tree });
      setShowCreate(false);
      setName(""); setDescription(""); setCategory("");
    } finally {
      setCreating(false);
    }
  }, [name, description, category, store.tree, create, toast]);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Policy Templates"
        action={<button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">+ Create Template</button>}
      />

      {showCreate && (
        <div className="bg-white border border-line rounded-lg p-4 space-y-3">
          <input placeholder="Template name *" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <p className="text-xs text-ink/50">Current policy builder tree will be saved as the template DSL.</p>
          <button onClick={handleCreate} disabled={creating || !name} className="px-4 py-1.5 bg-accent text-white rounded text-sm disabled:opacity-50 flex items-center gap-2">
            {creating && <Spinner />}
            Save Template
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {templates.map((t) => (
          <div key={t.id} className="bg-white border border-line rounded-lg p-4">
            <h3 className="font-medium text-sm">{t.name}</h3>
            {t.description && <p className="text-xs text-ink/60 mt-1">{t.description}</p>}
            <div className="flex items-center gap-2 mt-2">
              {t.category && <span className="text-xs bg-accentSoft text-accent px-2 py-0.5 rounded">{t.category}</span>}
              {t.module && <span className="text-xs text-ink/50 font-mono">{t.module}.{t.action}</span>}
            </div>
            <button onClick={() => handleApply(t)} className="mt-3 text-xs text-accent font-medium hover:underline">
              Apply to Builder →
            </button>
          </div>
        ))}
      </div>

      {templates.length === 0 && <p className="text-center py-8 text-ink/40">No templates yet</p>}
    </div>
  );
}
