import { create } from "zustand";
import { hasToken, getTokenPayload, clearAuth } from "@/lib/admin-api";

export interface SessionState {
  isAuthenticated: boolean;
  role: string | null;
  // Actions
  checkAuth: () => void;
  logout: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  isAuthenticated: false,
  role: null,
  checkAuth: () => {
    if (!hasToken()) {
      set({ isAuthenticated: false, role: null });
      return;
    }
    const payload = getTokenPayload();
    set({ isAuthenticated: true, role: payload?.role ?? null });
  },
  logout: () => {
    clearAuth();
    set({ isAuthenticated: false, role: null });
  },
}));
