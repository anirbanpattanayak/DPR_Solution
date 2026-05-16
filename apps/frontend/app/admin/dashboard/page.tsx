"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { adminApi, type ApiResponse } from "@/lib/admin-api";

interface AuditStats {
  total: number;
  allowed: number;
  denied: number;
  byModule: { module: string; count: number }[];
}

interface AccessSummary {
  mostDeniedPermissions: { permission: string; count: number }[];
  mostActiveUsers: { userId: string; requestCount: number }[];
}

const COLORS = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#8b5cf6"];

export default function DashboardPage() {
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [summary, setSummary] = useState<AccessSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      adminApi<ApiResponse<AuditStats>>("/v1/admin/audit/stats"),
      adminApi<ApiResponse<AccessSummary>>("/v1/admin/access-summary"),
    ])
      .then(([s, a]) => { setStats(s.data); setSummary(a.data); })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-danger">{error}</p>;
  if (!stats) return <p className="text-ink/50">Loading...</p>;

  const pieData = [
    { name: "Allowed", value: stats.allowed },
    { name: "Denied", value: stats.denied },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-ink">Dashboard</h2>

      {/* Stat Cards */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Requests" value={stats.total} />
        <StatCard label="Allowed" value={stats.allowed} color="text-success" />
        <StatCard label="Denied" value={stats.denied} color="text-danger" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-line p-4">
          <h3 className="text-sm font-medium mb-3">Allow vs Deny</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70} label>
                <Cell fill="#16a34a" />
                <Cell fill="#dc2626" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg border border-line p-4">
          <h3 className="text-sm font-medium mb-3">Requests by Module</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.byModule}>
              <XAxis dataKey="module" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      {summary && (
        <div className="grid grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-line p-4">
            <h3 className="text-sm font-medium mb-3">Most Denied Permissions</h3>
            <table className="w-full text-sm">
              <tbody>
                {summary.mostDeniedPermissions.map((d) => (
                  <tr key={d.permission} className="border-b border-line last:border-0">
                    <td className="py-1.5 font-mono text-xs">{d.permission}</td>
                    <td className="py-1.5 text-right text-danger font-medium">{d.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-lg border border-line p-4">
            <h3 className="text-sm font-medium mb-3">Most Active Users</h3>
            <table className="w-full text-sm">
              <tbody>
                {summary.mostActiveUsers.map((u) => (
                  <tr key={u.userId} className="border-b border-line last:border-0">
                    <td className="py-1.5 font-mono text-xs">{u.userId?.slice(0, 8)}...</td>
                    <td className="py-1.5 text-right font-medium">{u.requestCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color = "text-ink" }: { label: string; value: number; color?: string }) {
  return (
    <div className="bg-white rounded-lg border border-line p-4">
      <p className="text-xs text-ink/50 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value.toLocaleString()}</p>
    </div>
  );
}
