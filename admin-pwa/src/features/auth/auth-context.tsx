import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiGet, apiPost, setToken, setUnauthorizedHandler } from "@/lib/api";
import type { AuthResponse, User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const res = await apiGet<User>("/auth/me");
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setToken(null);
    });
    void loadMe();
  }, [loadMe]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiPost<AuthResponse>("/auth/login", { email, password });
    setToken(res.data.token);
    setUser(res.data.user);
    // recharge le profil complet (rôles/permissions)
    try {
      const me = await apiGet<User>("/auth/me");
      setUser(me.data);
    } catch {
      /* le user du login suffit */
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiPost("/auth/logout");
    } catch {
      /* token invalide : on déconnecte quand même */
    } finally {
      setToken(null);
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (!user) return false;
      const perms = user.permissions ?? [];
      const roles = user.roles ?? [];
      // Admin / super-admin ont tout
      if (roles.some((r) => ["admin", "super-admin", "super_admin"].includes(r))) {
        return true;
      }
      // Pas de permissions exposées → on laisse passer (mode dev)
      if (perms.length === 0) return true;
      return perms.includes(permission) || perms.includes("*");
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, hasPermission, refreshUser: loadMe }),
    [user, loading, login, logout, hasPermission, loadMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
