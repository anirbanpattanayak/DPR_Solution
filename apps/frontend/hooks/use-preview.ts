import { useState, useCallback } from "react";
import { policyService } from "@/services";
import { useToastStore } from "@/components/ui/toast";
import type { PreviewContext, PreviewResponse } from "@/types";

export function usePreview() {
  const [result, setResult] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToastStore();

  const run = useCallback(async (tree: unknown, context: PreviewContext) => {
    if (!tree) {
      toast.add("Build a tree first to preview", "error");
      return;
    }
    setLoading(true);
    try {
      const data = await policyService.preview(tree, context);
      setResult(data);
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Preview failed", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  return { result, loading, run };
}
