"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ToastContainer } from "@/components/ui/toast";
import { hasToken, getTokenPayload } from "@/lib/admin-api";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/admin/policies", label: "Policies", icon: "🛡️" },
  { href: "/admin/policy-builder", label: "Policy Builder", icon: "🔧" },
  { href: "/admin/templates", label: "Templates", icon: "📋" },
  { href: "/admin/tenants", label: "Tenants", icon: "🏢" },
  { href: "/admin/users", label: "Users", icon: "👥" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    // UX-only gate: check token exists and has admin role hint.
    // Real enforcement happens on backend — 403 responses redirect via adminApi.
    if (!hasToken()) {
      router.replace("/auth/login");
      return;
    }
    const payload = getTokenPayload();
    if (payload?.role !== "ADMIN") {
      router.replace("/auth/login");
      return;
    }
    setAuthorized(true);
  }, [router]);

  if (!authorized) {
    return <div className="flex items-center justify-center h-screen text-ink/50"><span className="animate-spin mr-2">⏳</span>Checking access...</div>;
  }

  return (
    <div className="flex h-screen bg-paper">
      <aside className="w-56 border-r border-line bg-white flex flex-col">
        <div className="p-4 border-b border-line">
          <h1 className="text-lg font-bold text-ink">DPR Admin</h1>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                pathname.startsWith(item.href)
                  ? "bg-accentSoft text-accent font-medium"
                  : "text-ink/70 hover:bg-gray-100"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto p-6">{children}</main>
      <ToastContainer />
    </div>
  );
}
