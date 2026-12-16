"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthUser } from "@/types";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
  logout: () => Promise<{ ok: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Authentication failed. Please try again.";
}

async function loadAdminUser(
  supabase: ReturnType<typeof createClient>,
  id: string,
  email: string | undefined
): Promise<AuthUser> {
  const profileResult = await supabase
    .from("profiles")
    .select("full_name, role, institute_id")
    .eq("id", id)
    .maybeSingle();

  if (profileResult.error) {
    throw new Error(`Unable to load your admin profile: ${profileResult.error.message}`);
  }
  if (
    !profileResult.data ||
    profileResult.data.role !== "admin" ||
    !profileResult.data.institute_id
  ) {
    throw new Error("This account does not have an administrator profile.");
  }

  const membershipResult = await supabase
    .from("institute_members")
    .select("institute_id")
    .eq("user_id", id)
    .eq("institute_id", profileResult.data.institute_id)
    .maybeSingle();

  if (membershipResult.error) {
    throw new Error(`Unable to verify your institute membership: ${membershipResult.error.message}`);
  }
  if (!membershipResult.data) {
    throw new Error("This account does not have an administrator membership.");
  }

  const name = profileResult.data.full_name;
  const avatarInitials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join("")
    .toUpperCase();

  return {
    id,
    name,
    email: email ?? "",
    role: "admin",
    avatarInitials,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const restoreSession = async () => {
      try {
        const supabase = createClient();
        const { data: subscriptionData } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_OUT" && active) {
            setUser(null);
          }
          if (event === "SIGNED_IN" && session?.user) {
            window.setTimeout(() => {
              void loadAdminUser(supabase, session.user.id, session.user.email)
                .then((adminUser) => {
                  if (active) setUser(adminUser);
                })
                .catch((error: unknown) => {
                  console.error("Unable to load the signed-in admin profile.", error);
                  if (active) setUser(null);
                });
            }, 0);
          }
        });
        unsubscribe = () => subscriptionData.subscription.unsubscribe();

        const {
          data: { user: authUser },
          error,
        } = await supabase.auth.getUser();

        if (error && error.name !== "AuthSessionMissingError") {
          throw error;
        }
        if (authUser) {
          const adminUser = await loadAdminUser(supabase, authUser.id, authUser.email);
          if (active) setUser(adminUser);
        }
      } catch (error) {
        console.error("Unable to restore the Supabase session.", error);
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        return { ok: false, error: error?.message ?? "Authentication failed." };
      }

      let adminUser: AuthUser;
      try {
        adminUser = await loadAdminUser(supabase, data.user.id, data.user.email);
      } catch (profileError) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error("Unable to clear a session without an admin membership.", signOutError);
        }
        return { ok: false, error: errorMessage(profileError) };
      }

      setUser(adminUser);
      return { ok: true, user: adminUser };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  const logout = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { error } = await createClient().auth.signOut();
      if (error) return { ok: false, error: error.message };
      setUser(null);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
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
