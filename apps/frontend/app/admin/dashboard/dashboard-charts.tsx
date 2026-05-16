"use client";

import { memo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import type { AuditStats, AccessSummary } from "@/types";

interface DashboardChartsProps {
  stats: AuditStats;
  summary: AccessSummary | null;
}

function DashboardChartsInner({ stats, summary }: DashboardChartsProps) {
  const pieData = [
    { name: "Allowed", value: stats.allowed },
    { name: "Denied", value: stats.denied },
  ];

  return (
    <>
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
    </>
  );
}

export default memo(DashboardChartsInner);
