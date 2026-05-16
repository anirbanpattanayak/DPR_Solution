import { adminApiFetch, adminApi } from "@/lib/admin-api";
import type { Template } from "@/types";

export const templateService = {
  list: () => adminApiFetch<Template[]>("/v1/admin/policy-templates"),

  create: (data: { name: string; description: string; category: string; conditionDsl: unknown }) =>
    adminApi("/v1/admin/policy-templates", { body: data }),
};
