"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { AuthResponse, Role } from "./types";

interface AuthUser {
  email: string;
  roles: Role[];
  token: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  loginUser: (data: AuthResponse) => void;
  logout: () => void;
  hasRole: (role: Role) => boolean;
  primaryRole: Role | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Decode JWT payload without a library to inspect claims
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Returns true if the token is valid AND has at least one role
function isTokenUsable(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;

  // Check expiry
  const exp = payload.exp as number | undefined;
  if (exp && Date.now() / 1000 > exp) return false;

  // Check roles — empty roles = broken/stale token
  const roles = (payload.roles as string) ?? "";
  if (!roles.trim()) return false;

  return true;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const token = localStorage.getItem("quiz_token");
      const stored = localStorage.getItem("quiz_user");

      if (token && stored) {
        // If token is expired or has no roles, clear it and force re-login
        if (!isTokenUsable(token)) {
          localStorage.removeItem("quiz_token");
          localStorage.removeItem("quiz_user");
        } else {
          const parsed = JSON.parse(stored);
          // Also validate stored roles are non-empty
          if (!parsed.roles || parsed.roles.length === 0) {
            localStorage.removeItem("quiz_token");
            localStorage.removeItem("quiz_user");
          } else {
            setUser({ ...parsed, token });
          }
        }
      }
    } catch {
      localStorage.removeItem("quiz_token");
      localStorage.removeItem("quiz_user");
    }
    setIsLoading(false);
  }, []);

  const loginUser = useCallback((data: AuthResponse) => {
    const authUser: AuthUser = {
      email: data.email,
      roles: data.roles as Role[],
      token: data.token,
    };
    localStorage.setItem("quiz_token", data.token);
    localStorage.setItem(
      "quiz_user",
      JSON.stringify({ email: data.email, roles: data.roles })
    );
    setUser(authUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("quiz_token");
    localStorage.removeItem("quiz_user");
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (role: Role) => user?.roles.includes(role) ?? false,
    [user]
  );

  const primaryRole: Role | null = user
    ? user.roles.includes("ADMIN")
      ? "ADMIN"
      : user.roles.includes("TEACHER")
        ? "TEACHER"
        : "STUDENT"
    : null;

  return (
    <AuthContext.Provider
      value={{ user, isLoading, loginUser, logout, hasRole, primaryRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
