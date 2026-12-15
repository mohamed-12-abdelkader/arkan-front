"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiRequest, ApiError } from "@/lib/api";

const AUTH_KEY = "arkan-auth";
const UNAUTHORIZED_EVENT = "arkan:unauthorized";

export type AuthUser = {
  id: number | string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role?: string;
  is_staff?: boolean;
  permissions?: string[];
};

type AuthSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken?: string;
};

type RegisterInput = {
  name: string;
  phone: string;
  password: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  accessToken: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  canAccessDashboard: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  hasPermission: (code: string) => boolean;
};

type LoginResponse = {
  user: AuthUser;
  access_token: string;
  refresh_token?: string;
  token?: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Read JWT `exp` (ms). Returns null if the token cannot be decoded. */
function getTokenExpiryMs(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string, skewMs = 5_000) {
  const exp = getTokenExpiryMs(token);
  if (exp == null) return false;
  return Date.now() >= exp - skewMs;
}

function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.accessToken || !parsed?.user) return null;
    if (isTokenExpired(parsed.accessToken)) {
      localStorage.removeItem(AUTH_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(session: AuthSession | null) {
  if (!session) {
    localStorage.removeItem(AUTH_KEY);
    return;
  }
  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
}

function canUseDashboard(user: AuthUser | null) {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.is_staff) return true;
  return (user.permissions ?? []).includes("dashboard.read");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const sessionRef = useRef<AuthSession | null>(null);
  sessionRef.current = session;

  const clearLocalSession = useCallback(() => {
    writeSession(null);
    setSession(null);
  }, []);

  useEffect(() => {
    setSession(readSession());
    setLoading(false);
  }, []);

  /**
   * Auto logout when access token expires.
   * Browsers clamp setTimeout to ~24.8 days — a larger delay can fire
   * immediately and wipe a fresh 90-day session right after login.
   */
  useEffect(() => {
    if (!session?.accessToken) return;

    const MAX_TIMEOUT_MS = 2_147_483_647;
    const CHECK_EVERY_MS = 60 * 60 * 1000; // hourly while tab is open

    const logoutIfExpired = () => {
      const token = sessionRef.current?.accessToken;
      if (!token) return;
      if (isTokenExpired(token, 0)) clearLocalSession();
    };

    const expMs = getTokenExpiryMs(session.accessToken);
    if (expMs == null) return;

    const remaining = expMs - Date.now();
    if (remaining <= 0) {
      clearLocalSession();
      return;
    }

    const timers: number[] = [];
    if (remaining <= MAX_TIMEOUT_MS) {
      timers.push(
        window.setTimeout(() => {
          clearLocalSession();
        }, remaining),
      );
    } else {
      timers.push(window.setInterval(logoutIfExpired, CHECK_EVERY_MS));
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") logoutIfExpired();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
        window.clearInterval(id);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session?.accessToken, clearLocalSession]);

  /** Logout when any API call returns 401 (expired / invalid session). */
  useEffect(() => {
    const onUnauthorized = () => {
      if (!sessionRef.current?.accessToken) return;
      clearLocalSession();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearLocalSession]);

  const applyAuthResponse = useCallback((data: LoginResponse) => {
    const next: AuthSession = {
      user: {
        ...data.user,
        permissions: data.user.permissions ?? [],
      },
      accessToken: data.access_token || data.token || "",
      refreshToken: data.refresh_token,
    };

    if (!next.accessToken) {
      throw new ApiError("لم يتم استلام رمز الدخول من الخادم", 500);
    }

    writeSession(next);
    setSession(next);
    return next.user;
  }, []);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const trimmed = identifier.trim();
      const isEmail = trimmed.includes("@");
      const body = isEmail
        ? { email: trimmed, password }
        : { phone: trimmed, password };

      const data = await apiRequest<LoginResponse>("/login", {
        method: "POST",
        body,
      });

      return applyAuthResponse(data);
    },
    [applyAuthResponse],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const data = await apiRequest<LoginResponse>("/user/register", {
        method: "POST",
        body: {
          name: input.name.trim(),
          phone: input.phone.trim(),
          password: input.password,
        },
      });
      return applyAuthResponse(data);
    },
    [applyAuthResponse],
  );

  const logout = useCallback(async () => {
    const token = sessionRef.current?.accessToken;
    const refresh = sessionRef.current?.refreshToken;
    try {
      if (token && !isTokenExpired(token)) {
        await apiRequest("/logout", {
          method: "POST",
          token,
          body: refresh ? { refresh_token: refresh } : {},
        });
      }
    } catch {
      // ignore logout network errors
    } finally {
      clearLocalSession();
    }
  }, [clearLocalSession]);

  const hasPermission = useCallback(
    (code: string) => {
      const user = session?.user;
      if (!user) return false;
      if (user.role === "admin") return true;
      return (user.permissions ?? []).includes(code);
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      accessToken: session?.accessToken ?? null,
      loading,
      isAuthenticated: !!session?.accessToken,
      canAccessDashboard: canUseDashboard(session?.user ?? null),
      login,
      register,
      logout,
      hasPermission,
    }),
    [session, loading, login, register, logout, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
