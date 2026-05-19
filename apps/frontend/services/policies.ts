import { adminApiFetch, adminApi } from "@/lib/admin-api";
import type { Policy, PolicyUiData, PreviewContext, PreviewResponse } from "@/types";

export const policyService = {
  list: () => adminApiFetch<Policy[]>("/v1/policies"),

  getUi: (id: string) => adminApiFetch<PolicyUiData>(`/v1/admin/policies/${id}/ui`),

  createUi: (data: {
    name: string;
    module: string;
    action: string;
    effect: string;
    priority?: number;
    description?: string;
    category?: string;
    tags?: string[];
    tree: unknown;
  }) => adminApi("/v1/admin/policies/ui", { body: data }),

  updateUi: (id: string, data: {
    name?: string;
    tree?: unknown;
    effect?: string;
    priority?: number;
    description?: string;
    category?: string;
    tags?: string[];
  }) => adminApi(`/v1/admin/policies/${id}/ui`, { method: "PATCH", body: data }),

  remove: (id: string) =>
    adminApi(`/v1/policies/${id}`, { method: "DELETE" }),

  preview: (tree: unknown, context: PreviewContext) =>
    adminApiFetch<PreviewResponse>("/v1/admin/policy/preview", { body: { tree, context } }),
};
