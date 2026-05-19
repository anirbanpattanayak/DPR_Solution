"use client";

import { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { usePolicies } from "@/hooks";
import { PageLoader } from "@/components/ui/spinner";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";

const RISK_COLORS: Record<string, "danger" | "accent" | "neutral"> = {
  high: "danger",
  medium: "accent",
  low: "neutral",
};

export default function PoliciesPage() {
  const { policies, loading, remove } = usePolicies();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const categories = useMemo(
    () => [...new Set(policies.map((p) => p.category).filter(Boolean))] as string[],
    [policies]
  );

  const filtered = useMemo(
    () => policies.filter((p) => {
      const matchesSearch = !search || (p.name ?? p.module).toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !categoryFilter || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    }),
    [policies, search, categoryFilter]
  );

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try { await remove(id); } finally { setDeletingId(null); setConfirmId(null); }
  }, [remove]);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Policies"
        action={<Link href="/admin/policy-builder" className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">+ New Policy</Link>}
      />

      <div className="flex gap-3">
        <input type="text" placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} className="border border-line rounded-md px-3 py-1.5 text-sm flex-1 max-w-xs" />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="border border-line rounded-md px-3 py-1.5 text-sm">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-lg border border-line overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-line">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Name</th>
              <th className="text-left px-4 py-2 font-medium">Module.Action</th>
              <th className="text-left px-4 py-2 font-medium">Effect</th>
              <th className="text-left px-4 py-2 font-medium">Risk</th>
              <th className="text-left px-4 py-2 font-medium">Category</th>
              <th className="text-left px-4 py-2 font-medium">v</th>
              <th className="text-left px-4 py-2 font-medium">Updated</th>
              <th className="text-right px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0 hover:bg-gray-50">
                <td className="px-4 py-2">
                  <div className="font-medium">{p.name ?? "—"}</div>
                  {p.description && <div className="text-xs text-ink/50 truncate max-w-[200px]">{p.description}</div>}
                </td>
                <td className="px-4 py-2 font-mono text-xs">{p.module}.{p.action}</td>
                <td className="px-4 py-2">
                  <Badge variant={p.effect === "ALLOW" ? "success" : "danger"}>{p.effect}</Badge>
                </td>
                <td className="px-4 py-2">
                  {p.riskLevel ? (
                    <Badge variant={RISK_COLORS[p.riskLevel.toLowerCase()] ?? "neutral"}>{p.riskLevel}</Badge>
                  ) : "—"}
                </td>
                <td className="px-4 py-2 text-ink/60">{p.category ?? "—"}</td>
                <td className="px-4 py-2 text-ink/50">v{p.version}</td>
                <td className="px-4 py-2 text-xs text-ink/50">{new Date(p.updatedAt).toLocaleDateString()}</td>
                <td className="px-4 py-2 text-right space-x-2">
                  <Link href={`/admin/policy-builder?id=${p.id}`} className="text-accent text-xs hover:underline">Edit</Link>
                  {confirmId === p.id ? (
                    <>
                      <button onClick={() => handleDelete(p.id)} disabled={deletingId === p.id} className="text-danger text-xs font-bold hover:underline disabled:opacity-50">
                        {deletingId === p.id ? "..." : "Confirm"}
                      </button>
                      <button onClick={() => setConfirmId(null)} className="text-ink/50 text-xs hover:underline">Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmId(p.id)} className="text-danger text-xs hover:underline">Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="text-center py-8 text-ink/40">No policies found</p>}
      </div>
    </div>
  );
}
