import { adminApi } from "@/lib/admin-api";
import type { AssignRolePayload } from "@/types";

export const userService = {
  assignTenant: (userId: string, tenantId: string) =>
    adminApi(`/v1/admin/users/${userId}/tenant`, { method: "PATCH", body: { tenantId } }),

  assignRole: (data: AssignRolePayload) =>
    adminApi("/v1/access-control/user-roles", { body: data }),
};
