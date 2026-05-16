"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type ApiResponse } from "@/lib/admin-api";

interface Policy {
  id: string;
  name: string | null;
  module: string;
  action: string;
  effect: "ALLOW" | "DENY";
  category: string | null;
  tags: string[];
  version: number;
  isActive: boolean;
  description: string | null;
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi<ApiResponse<Policy[]>>("/v1/policies")
      .then((r) => setPolicies(r.data))
      .catch((e) => setError(e.message));
  }, []);

  const filtered = policies.filter((p) => {
    const matchesSearch = !search || (p.name ?? p.module).toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = [...new Set(policies.map((p) => p.category).filter(Boolean))] as string[];

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this policy?")) return;
    await adminApi(`/v1/policies/${id}`, { method: "DELETE" });
    setPolicies((prev) => prev.filter((p) => p.id !== id));
  };

  if (error) return <p className="text-danger">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-ink">Policies</h2>
        <Link href="/admin/policy-builder" className="px-4 py-2 bg-accent text-white rounded-md text-sm font-medium">
          + New Policy
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-line rounded-md px-3 py-1.5 text-sm flex-1 max-w-xs"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-line rounded-md px-3 py-1.5 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Policy Table */}
      <div className="bg-white rounded-lg border border-line overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-line">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Name</th>
              <th className="text-left px-4 py-2 font-medium">Module.Action</th>
              <th className="text-left px-4 py-2 font-medium">Effect</th>
              <th className="text-left px-4 py-2 font-medium">Category</th>
              <th className="text-left px-4 py-2 font-medium">Tags</th>
              <th className="text-left px-4 py-2 font-medium">v</th>
              <th className="text-right px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0 hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{p.name ?? "—"}</td>
                <td className="px-4 py-2 font-mono text-xs">{p.module}.{p.action}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.effect === "ALLOW" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {p.effect}
                  </span>
                </td>
                <td className="px-4 py-2 text-ink/60">{p.category ?? "—"}</td>
                <td className="px-4 py-2">
                  {p.tags?.map((t) => (
                    <span key={t} className="inline-block bg-accentSoft text-accent text-xs px-1.5 py-0.5 rounded mr-1">{t}</span>
                  ))}
                </td>
                <td className="px-4 py-2 text-ink/50">v{p.version}</td>
                <td className="px-4 py-2 text-right space-x-2">
                  <Link href={`/admin/policy-builder?id=${p.id}`} className="text-accent text-xs hover:underline">Edit</Link>
                  <button onClick={() => handleDelete(p.id)} className="text-danger text-xs hover:underline">Delete</button>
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
