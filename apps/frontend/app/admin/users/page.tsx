"use client";

import { useState } from "react";
import { adminApi, type ApiResponse } from "@/lib/admin-api";

export default function UsersPage() {
  const [userId, setUserId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const assignTenant = async () => {
    if (!userId || !tenantId) return;
    setError(""); setMessage("");
    try {
      await adminApi(`/v1/admin/users/${userId}/tenant`, { method: "PATCH", body: { tenantId } });
      setMessage("User assigned to tenant");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  };

  const assignRole = async () => {
    if (!userId || !roleId) return;
    setError(""); setMessage("");
    try {
      await adminApi("/v1/access-control/user-roles", { body: { userId, roleId } });
      setMessage("Role assigned to user");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div className="space-y-6 max-w-lg">
      <h2 className="text-2xl font-bold text-ink">User Management</h2>

      {message && <p className="text-sm text-success bg-green-50 border border-green-200 rounded px-3 py-2">{message}</p>}
      {error && <p className="text-sm text-danger bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}

      {/* Assign Tenant */}
      <div className="bg-white border border-line rounded-lg p-4 space-y-3">
        <h3 className="font-medium text-sm">Assign User to Tenant</h3>
        <input placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <input placeholder="Tenant ID" value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <button onClick={assignTenant} className="px-4 py-1.5 bg-accent text-white rounded text-sm font-medium">Assign Tenant</button>
      </div>

      {/* Assign Role */}
      <div className="bg-white border border-line rounded-lg p-4 space-y-3">
        <h3 className="font-medium text-sm">Assign Role to User</h3>
        <input placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <input placeholder="Role ID" value={roleId} onChange={(e) => setRoleId(e.target.value)} className="w-full border border-line rounded px-3 py-1.5 text-sm" />
        <button onClick={assignRole} className="px-4 py-1.5 bg-accent text-white rounded text-sm font-medium">Assign Role</button>
      </div>
    </div>
  );
}
