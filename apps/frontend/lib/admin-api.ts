import { getBackendBaseUrl } from "./api";

type RequestOptions = {
  method?: string;
  body?: unknown;
  params?: Record<string, string>;
};

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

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

export function clearAuth() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("tenant_id");
}

/** Check if a token exists (for UX gating only — never trust role on frontend) */
export function hasToken(): boolean {
  return !!getToken();
}

/**
 * Decode JWT payload for UX hints only (display name, role badge).
 * NEVER use this for authorization — backend enforces all access control.
 */
export function getTokenPayload(): { role?: string; sub?: string; email?: string } | null {
  const token = getToken();
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    return JSON.parse(atob(parts[1]));
  } catch {
    return null;
  }
}

function handleAuthError(status: number): never {
  if (status === 401) {
    clearAuth();
    if (typeof window !== "undefined") {
      window.location.href = "/auth/login";
    }
    throw new ApiError("Session expired. Please log in again.", 401);
  }
  if (status === 403) {
    throw new ApiError("Access denied. You do not have permission.", 403);
  }
  throw new ApiError("An unexpected error occurred.", status);
}

/** Typed wrapper that unwraps ApiResponse<T> and returns just the data */
export async function adminApiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const res = await adminApi<ApiResponse<T>>(path, options);
  return res.data;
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

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      handleAuthError(res.status);
    }
    const json = await res.json().catch(() => null);
    const message = (json as { message?: string })?.message ?? `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  const json = await res.json().catch(() => null);
  return json as T;
}
