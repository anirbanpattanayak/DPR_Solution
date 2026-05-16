"use client";

import { useEffect, useState } from "react";
import { adminApi, type ApiResponse } from "@/lib/admin-api";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
}

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");

  const load = () => {
    adminApi<ApiResponse<Tenant[]>>("/v1/admin/tenants")
      .then((r) => setTenants(r.data))
      .catch((e) => setError(e.message));
  };

  useEffect(load, []);

  const handleCreate = async () => {
    if (!name || !slug) return;
    try {
      await adminApi("/v1/admin/tenants", { body: { name, slug } });
      setShowCreate(false);
      setName(""); setSlug("");
      load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await adminApi(`/v1/admin/tenants/${id}`, { method: "PATCH", body: { isActive: !isActive } });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-ink">Tenants</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">
          + Create Tenant
        </button>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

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
          <button onClick={handleCreate} className="px-4 py-1.5 bg-accent text-white rounded text-sm">Create</button>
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
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {t.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-2 text-xs text-ink/50">{new Date(t.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => toggleActive(t.id, t.isActive)} className="text-xs text-accent hover:underline">
                    {t.isActive ? "Disable" : "Enable"}
                  </button>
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
