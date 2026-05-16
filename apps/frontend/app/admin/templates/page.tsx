"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, type ApiResponse } from "@/lib/admin-api";
import { usePolicyBuilderStore, type UiTreeNode } from "@/store/policy-builder";
import { dslToTree } from "@/lib/dsl-tree";

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  conditionDsl: Record<string, unknown>;
  module: string | null;
  action: string | null;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const store = usePolicyBuilderStore();

  useEffect(() => {
    adminApi<ApiResponse<Template[]>>("/v1/admin/policy-templates")
      .then((r) => setTemplates(r.data))
      .catch((e) => setError(e.message));
  }, []);

  const handleApply = (template: Template) => {
    store.reset();
    store.setTree(dslToTree(template.conditionDsl));
    if (template.module) store.setMetadata({ module: template.module });
    if (template.action) store.setMetadata({ action: template.action });
    router.push("/admin/policy-builder");
  };

  const handleCreate = async () => {
    if (!name) return;
    if (!store.tree) { setError("Build a policy first to save as template"); return; }
    await adminApi("/v1/admin/policy-templates", {
      body: { name, description, category, conditionDsl: store.tree },
    });
    setShowCreate(false);
    setName(""); setDescription(""); setCategory("");
    const r = await adminApi<ApiResponse<Template[]>>("/v1/admin/policy-templates");
    setTemplates(r.data);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-ink">Policy Templates</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">
          + Create Template
        </button>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

      {showCreate && (
        <div className="bg-white border border-line rounded-lg p-4 space-y-3">
          <input placeholder="Template name" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
          <p className="text-xs text-ink/50">Current policy builder tree will be saved as the template DSL.</p>
          <button onClick={handleCreate} className="px-4 py-1.5 bg-accent text-white rounded text-sm">Save Template</button>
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

      {templates.length === 0 && !error && <p className="text-center py-8 text-ink/40">No templates yet</p>}
    </div>
  );
}
