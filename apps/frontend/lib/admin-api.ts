import { getBackendBaseUrl } from "./api";

type RequestOptions = {
  method?: string;
  body?: unknown;
  params?: Record<string, string>;
};

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
}

function getTenantId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("tenant_id");
}

export function setAuthToken(token: string) {
  localStorage.setItem("auth_token", token);
}

export function setTenantId(id: string) {
  localStorage.setItem("tenant_id", id);
}

export async function adminApi<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = getBackendBaseUrl();
  const url = new URL(`${base.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`);

  if (options.params) {
    Object.entries(options.params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const tenantId = getTenantId();
  if (tenantId) headers["X-Tenant-Id"] = tenantId;

  const res = await fetch(url.toString(), {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? `Request failed (${res.status})`);
  return json as T;
}

// Typed response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}
