import { useState, useEffect, useCallback } from "react";
import { tenantService } from "@/services";
import { useToastStore } from "@/components/ui/toast";
import type { Tenant, CreateTenantPayload } from "@/types";

export function useTenants() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToastStore();

  const load = useCallback(async () => {
    try {
      const data = await tenantService.list();
      setTenants(data);
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Failed to load tenants", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data: CreateTenantPayload) => {
    await tenantService.create(data);
    toast.add("Tenant created!", "success");
    await load();
  }, [toast, load]);

  const toggleActive = useCallback(async (id: string, isActive: boolean) => {
    await tenantService.update(id, { isActive: !isActive });
    toast.add(`Tenant ${isActive ? "disabled" : "enabled"}`, "success");
    await load();
  }, [toast, load]);

  return { tenants, loading, create, toggleActive, reload: load };
}
