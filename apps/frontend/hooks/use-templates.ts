import { useState, useEffect, useCallback } from "react";
import { templateService } from "@/services";
import { useToastStore } from "@/components/ui/toast";
import type { Template } from "@/types";

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToastStore();

  const load = useCallback(async () => {
    try {
      const data = await templateService.list();
      setTemplates(data);
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Failed to load templates", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data: { name: string; description: string; category: string; conditionDsl: unknown }) => {
    await templateService.create(data);
    toast.add("Template created!", "success");
    await load();
  }, [toast, load]);

  return { templates, loading, create, reload: load };
}
