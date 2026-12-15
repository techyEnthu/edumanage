"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DEMO_USERS } from "@/data/mock-data";
import { AuthUser, UserRole } from "@/types";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string, role?: UserRole, rememberMe?: boolean) => Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
  loginAsRole: (role: UserRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "edumanage_demo_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          setUser(JSON.parse(saved) as AuthUser);
        }
      } catch {
        // Ignore storage parse errors
      } finally {
        setIsLoading(false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persistUser = (nextUser: AuthUser, rememberMe = true) => {
    setUser(nextUser);
    try {
      const serialized = JSON.stringify(nextUser);
      if (rememberMe) {
        localStorage.setItem(STORAGE_KEY, serialized);
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, serialized);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const login = async (
    email: string,
    password: string,
    roleOverride?: UserRole,
    rememberMe = true
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> => {
    // Future Supabase Auth integration point:
    // const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    await new Promise((r) => setTimeout(r, 450));

    if (!password || password.length < 4) {
      return { ok: false, error: "Invalid credentials. Password must be at least 4 characters." };
    }

    const normalized = email.trim().toLowerCase();
    let matchedRole: UserRole = roleOverride ?? "admin";

    if (!roleOverride) {
      if (normalized.includes("ananya") || normalized.includes("teacher")) {
        matchedRole = "teacher";
      } else if (normalized.includes("aarav") || normalized.includes("student")) {
        matchedRole = "student";
      } else {
        matchedRole = "admin";
      }
    }

    const demoUser: AuthUser = {
      ...DEMO_USERS[matchedRole],
      email: normalized || DEMO_USERS[matchedRole].email,
    };

    persistUser(demoUser, rememberMe);
    return { ok: true, user: demoUser };
  };

  const loginAsRole = (role: UserRole) => {
    persistUser(DEMO_USERS[role], true);
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginAsRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
