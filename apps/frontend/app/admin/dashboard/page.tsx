"use client";

import { memo, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { dashboardService } from "@/services";
import { PageLoader } from "@/components/ui/spinner";
import { useToastStore } from "@/components/ui/toast";
import type { AuditStats, AccessSummary } from "@/types";

const DashboardCharts = dynamic(() => import("./dashboard-charts"), {
  loading: () => <PageLoader />,
  ssr: false,
});

export default function DashboardPage() {
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [summary, setSummary] = useState<AccessSummary | null>(null);
  const toast = useToastStore();

  useEffect(() => {
    Promise.all([dashboardService.getStats(), dashboardService.getAccessSummary()])
      .then(([s, a]) => { setStats(s); setSummary(a); })
      .catch((e: Error) => toast.add(e.message, "error"));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!stats) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-ink">Dashboard</h2>
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Requests" value={stats.total} />
        <StatCard label="Allowed" value={stats.allowed} color="text-success" />
        <StatCard label="Denied" value={stats.denied} color="text-danger" />
      </div>
      <DashboardCharts stats={stats} summary={summary} />
    </div>
  );
}

const StatCard = memo(function StatCard({ label, value, color = "text-ink" }: { label: string; value: number; color?: string }) {
  return (
    <div className="bg-white rounded-lg border border-line p-4">
      <p className="text-xs text-ink/50 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value.toLocaleString()}</p>
    </div>
  );
});
