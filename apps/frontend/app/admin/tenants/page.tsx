"use client";

import { useState, useCallback } from "react";
import { useTenants } from "@/hooks";
import { PageLoader, Spinner } from "@/components/ui/spinner";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";

export default function TenantsPage() {
  const { tenants, loading, create, toggleActive } = useTenants();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [creating, setCreating] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleCreate = useCallback(async () => {
    if (!name.trim() || !slug.trim()) return;
    setCreating(true);
    try {
      await create({ name: name.trim(), slug: slug.trim() });
      setShowCreate(false);
      setName(""); setSlug("");
    } finally {
      setCreating(false);
    }
  }, [name, slug, create]);

  const handleToggle = useCallback(async (id: string, isActive: boolean) => {
    setTogglingId(id);
    try {
      await toggleActive(id, isActive);
    } finally {
      setTogglingId(null);
      setConfirmId(null);
    }
  }, [toggleActive]);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tenants"
        action={<button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">+ Create Tenant</button>}
      />

      {showCreate && (
        <div className="bg-white border border-line rounded-lg p-4 flex gap-3 items-end">
          <label className="flex-1 text-xs text-ink/60">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-0.5 w-full border border-line rounded px-3 py-1.5 text-sm" />
          </label>
          <label className="flex-1 text-xs text-ink/60">
            Slug
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className="mt-0.5 w-full border border-line rounded px-3 py-1.5 text-sm" placeholder="my-company" />
          </label>
          <button onClick={handleCreate} disabled={creating || !name.trim() || !slug.trim()} className="px-4 py-1.5 bg-accent text-white rounded text-sm disabled:opacity-50 flex items-center gap-2">
            {creating && <Spinner />}
            Create
          </button>
        </div>
      )}

      <div className="bg-white rounded-lg border border-line overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-line">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Name</th>
              <th className="text-left px-4 py-2 font-medium">Slug</th>
              <th className="text-left px-4 py-2 font-medium">Status</th>
              <th className="text-left px-4 py-2 font-medium">Created</th>
              <th className="text-right px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((t) => (
              <tr key={t.id} className="border-b border-line last:border-0">
                <td className="px-4 py-2 font-medium">{t.name}</td>
                <td className="px-4 py-2 font-mono text-xs text-ink/60">{t.slug}</td>
                <td className="px-4 py-2">
                  <Badge variant={t.isActive ? "success" : "neutral"}>{t.isActive ? "Active" : "Disabled"}</Badge>
                </td>
                <td className="px-4 py-2 text-xs text-ink/50">{new Date(t.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-2 text-right">
                  {confirmId === t.id ? (
                    <span className="space-x-2">
                      <button onClick={() => handleToggle(t.id, t.isActive)} disabled={togglingId === t.id} className="text-danger text-xs font-bold hover:underline disabled:opacity-50">
                        {togglingId === t.id ? "..." : "Confirm"}
                      </button>
                      <button onClick={() => setConfirmId(null)} className="text-ink/50 text-xs hover:underline">Cancel</button>
                    </span>
                  ) : (
                    <button onClick={() => setConfirmId(t.id)} className="text-xs text-accent hover:underline">
                      {t.isActive ? "Disable" : "Enable"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {tenants.length === 0 && <p className="text-center py-8 text-ink/40">No tenants</p>}
      </div>
    </div>
  );
}
