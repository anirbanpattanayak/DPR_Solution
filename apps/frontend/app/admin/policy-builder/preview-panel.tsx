"use client";

import { memo, useState, useCallback } from "react";
import { usePolicyBuilderStore } from "@/store/policy-builder";
import { adminApi, type ApiResponse } from "@/lib/admin-api";
import { useToastStore } from "@/components/ui/toast";
import { Spinner } from "@/components/ui/spinner";

interface PreviewResponse {
  result: boolean;
  decision: string;
  explanation: string[];
}

function PolicyPreviewPanelInner() {
  const tree = usePolicyBuilderStore((s) => s.tree);
  const previewResult = usePolicyBuilderStore((s) => s.previewResult);
  const setPreviewResult = usePolicyBuilderStore((s) => s.setPreviewResult);
  const toast = useToastStore();

  const [userId, setUserId] = useState("user-1");
  const [userRole, setUserRole] = useState("ADMIN");
  const [resourceStatus, setResourceStatus] = useState("draft");
  const [resourceCreatedBy, setResourceCreatedBy] = useState("user-1");
  const [loading, setLoading] = useState(false);

  const handlePreview = useCallback(async () => {
    if (!tree) {
      toast.add("Build a tree first to preview", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi<ApiResponse<PreviewResponse>>("/v1/admin/policy/preview", {
        body: {
          tree,
          context: {
            user: { id: userId, role: userRole, companyId: null },
            resource: { status: resourceStatus, createdBy: resourceCreatedBy },
          },
        },
      });
      setPreviewResult({ decision: res.data.decision, explanation: res.data.explanation });
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Preview failed", "error");
    } finally {
      setLoading(false);
    }
  }, [tree, userId, userRole, resourceStatus, resourceCreatedBy, setPreviewResult, toast]);

  return (
    <div className="bg-white border border-line rounded-lg p-4 space-y-3">
      <h3 className="font-bold text-sm text-ink">Preview</h3>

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
        disabled={loading || !tree}
        className="w-full py-1.5 bg-accent text-white rounded text-xs font-medium disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading && <Spinner />}
        {loading ? "Evaluating..." : "Run Preview"}
      </button>

      {previewResult && (
        <div className="space-y-2">
          <div className={`text-center py-2 rounded font-bold text-sm ${previewResult.decision === "ALLOW" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {previewResult.decision}
          </div>
          <div className="text-xs space-y-0.5 font-mono bg-gray-50 p-2 rounded max-h-48 overflow-auto">
            {previewResult.explanation.map((line, i) => (
              <p key={i} className="whitespace-pre">{line}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export const PolicyPreviewPanel = memo(PolicyPreviewPanelInner);
