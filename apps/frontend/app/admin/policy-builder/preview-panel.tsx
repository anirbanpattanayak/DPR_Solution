"use client";

import { useState } from "react";
import { usePolicyBuilderStore } from "@/store/policy-builder";
import { adminApi, type ApiResponse } from "@/lib/admin-api";

interface PreviewResponse {
  result: boolean;
  decision: string;
  explanation: string[];
}

export function PolicyPreviewPanel() {
  const store = usePolicyBuilderStore();
  const [userId, setUserId] = useState("user-1");
  const [userRole, setUserRole] = useState("ADMIN");
  const [resourceStatus, setResourceStatus] = useState("draft");
  const [resourceCreatedBy, setResourceCreatedBy] = useState("user-1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePreview = async () => {
    if (!store.tree) return;
    setLoading(true);
    setError("");
    try {
      const res = await adminApi<ApiResponse<PreviewResponse>>("/v1/admin/policy/preview", {
        body: {
          tree: store.tree,
          context: {
            user: { id: userId, role: userRole, companyId: null },
            resource: { status: resourceStatus, createdBy: resourceCreatedBy },
          },
        },
      });
      store.setPreviewResult({ decision: res.data.decision, explanation: res.data.explanation });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Preview failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-72 border-l border-line bg-white p-4 flex flex-col gap-3 overflow-auto">
      <h3 className="font-bold text-sm text-ink">Preview</h3>

      {/* Context Inputs */}
      <div className="space-y-2">
        <label className="block text-xs text-ink/60">
          User ID
          <input value={userId} onChange={(e) => setUserId(e.target.value)} className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs" />
        </label>
        <label className="block text-xs text-ink/60">
          User Role
          <select value={userRole} onChange={(e) => setUserRole(e.target.value)} className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs">
            <option value="ADMIN">ADMIN</option>
            <option value="USER">USER</option>
          </select>
        </label>
        <label className="block text-xs text-ink/60">
          Resource Status
          <input value={resourceStatus} onChange={(e) => setResourceStatus(e.target.value)} className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs" />
        </label>
        <label className="block text-xs text-ink/60">
          Resource CreatedBy
          <input value={resourceCreatedBy} onChange={(e) => setResourceCreatedBy(e.target.value)} className="mt-0.5 w-full border border-line rounded px-2 py-1 text-xs" />
        </label>
      </div>

      <button
        onClick={handlePreview}
        disabled={loading || !store.tree}
        className="w-full py-1.5 bg-accent text-white rounded text-xs font-medium disabled:opacity-50"
      >
        {loading ? "Evaluating..." : "Run Preview"}
      </button>

      {error && <p className="text-xs text-danger">{error}</p>}

      {/* Result */}
      {store.previewResult && (
        <div className="space-y-2">
          <div className={`text-center py-2 rounded font-bold text-sm ${store.previewResult.decision === "ALLOW" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {store.previewResult.decision}
          </div>
          <div className="text-xs space-y-0.5 font-mono bg-gray-50 p-2 rounded max-h-48 overflow-auto">
            {store.previewResult.explanation.map((line, i) => (
              <p key={i} className="whitespace-pre">{line}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
