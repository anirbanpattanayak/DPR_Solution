const DEFAULT_BACKEND_URL = "http://localhost:3001";

export type AuthPayload = {
  email: string;
  password: string;
  name?: string;
};

export type AuthResponse = {
  token?: string;
  accessToken?: string;
  user?: {
    id?: string;
    email?: string;
    name?: string | null;
  };
  message?: string;
};

export function getBackendBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    DEFAULT_BACKEND_URL
  );
}

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function authRequest(path: "/auth/login" | "/auth/signup", payload: AuthPayload) {
  const response = await fetch(joinUrl(getBackendBaseUrl(), path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const data = (await response.json().catch(() => null)) as AuthResponse | null;

  if (!response.ok) {
    const message = data?.message || "Request failed. Please try again.";
    throw new Error(message);
  }

  return data;
}

export function extractAuthToken(response: AuthResponse | null | undefined) {
  return response?.token ?? response?.accessToken ?? null;
}
