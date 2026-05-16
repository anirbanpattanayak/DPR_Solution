"use client";

import { useState, useCallback } from "react";
import { userService } from "@/services";
import { useToastStore } from "@/components/ui/toast";
import { Spinner } from "@/components/ui/spinner";
import { PageHeader } from "@/components/ui/page-header";

export default function UsersPage() {
  const [userId, setUserId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [loadingTenant, setLoadingTenant] = useState(false);
  const [loadingRole, setLoadingRole] = useState(false);
  const toast = useToastStore();

  const assignTenant = useCallback(async () => {
    if (!userId || !tenantId) { toast.add("User ID and Tenant ID are required", "error"); return; }
    setLoadingTenant(true);
    try {
      await userService.assignTenant(userId, tenantId);
      toast.add("User assigned to tenant", "success");
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Failed", "error");
    } finally { setLoadingTenant(false); }
  }, [userId, tenantId, toast]);

  const assignRole = useCallback(async () => {
    if (!userId || !roleId) { toast.add("User ID and Role ID are required", "error"); return; }
    setLoadingRole(true);
    try {
      await userService.assignRole({ userId, roleId });
      toast.add("Role assigned to user", "success");
    } catch (e: unknown) {
      toast.add(e instanceof Error ? e.message : "Failed", "error");
    } finally { setLoadingRole(false); }
  }, [userId, roleId, toast]);

  return (
    <div className="space-y-6 max-w-lg">
      <PageHeader title="User Management" />

      <div className="bg-white border border-line rounded-lg p-4 space-y-3">
        <h3 className="font-medium text-sm">Assign User to Tenant</h3>
        <input placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <input placeholder="Tenant ID" value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <button onClick={assignTenant} disabled={loadingTenant || !userId || !tenantId} className="px-4 py-1.5 bg-accent text-white rounded text-sm font-medium disabled:opacity-50 flex items-center gap-2">
          {loadingTenant && <Spinner />}
          Assign Tenant
        </button>
      </div>

      <div className="bg-white border border-line rounded-lg p-4 space-y-3">
        <h3 className="font-medium text-sm">Assign Role to User</h3>
        <input placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <input placeholder="Role ID" value={roleId} onChange={(e) => setRoleId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <button onClick={assignRole} disabled={loadingRole || !userId || !roleId} className="px-4 py-1.5 bg-accent text-white rounded text-sm font-medium disabled:opacity-50 flex items-center gap-2">
          {loadingRole && <Spinner />}
          Assign Role
        </button>
      </div>
    </div>
  );
}
