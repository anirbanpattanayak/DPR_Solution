import { adminApiFetch, adminApi } from "@/lib/admin-api";
import type { Tenant, CreateTenantPayload } from "@/types";

export const tenantService = {
  list: () => adminApiFetch<Tenant[]>("/v1/admin/tenants"),

  create: (data: CreateTenantPayload) =>
    adminApi("/v1/admin/tenants", { body: data }),

  update: (id: string, data: { isActive: boolean }) =>
    adminApi(`/v1/admin/tenants/${id}`, { method: "PATCH", body: data }),
};
