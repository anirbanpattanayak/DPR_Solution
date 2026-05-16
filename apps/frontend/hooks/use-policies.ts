import { useState, useEffect, useCallback } from "react";
import { policyService } from "@/services";
import { useToastStore } from "@/components/ui/toast";
import type { Policy } from "@/types";

export function usePolicies() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToastStore();

  const load = useCallback(async () => {
    try {
      const data = await policyService.list();
      setPolicies(data);
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Failed to load policies", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const remove = useCallback(async (id: string) => {
    await policyService.remove(id);
    setPolicies((prev) => prev.filter((p) => p.id !== id));
    toast.add("Policy deleted", "success");
  }, [toast]);

  return { policies, loading, remove, reload: load };
}
