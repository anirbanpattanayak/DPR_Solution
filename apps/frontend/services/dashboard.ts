import { adminApiFetch } from "@/lib/admin-api";
import type { AuditStats, AccessSummary } from "@/types";

export const dashboardService = {
  getStats: () => adminApiFetch<AuditStats>("/v1/admin/audit/stats"),
  getAccessSummary: () => adminApiFetch<AccessSummary>("/v1/admin/access-summary"),
};
