"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase";

type AdminStatus = { userId: string; isAdmin: boolean };

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isAdminLoading: boolean;
  // True while the current session is the one a password-recovery link
  // created and no new password has been set yet. Drives showing
  // SetNewPasswordPane instead of the normal account view.
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
};

// Holds the recovery session's session_id (stable across token refreshes).
// Comparing ids rather than reacting to events matters: auth-js also emits
// SIGNED_IN for the same session on reload and on tab hidden -> visible, while
// a real new sign-in (even by the same user) gets a new session_id.
const RECOVERY_STORAGE_KEY = "sb-password-recovery-session";

function sessionIdOf(session: Session | null): string | null {
  try {
    const payload = session?.access_token.split(".")[1];
    return payload ? JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).session_id ?? null : null;
  } catch {
    return null;
  }
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  isAdmin: false,
  isAdminLoading: true,
  isPasswordRecovery: false,
  clearPasswordRecovery: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [recoverySessionId, setRecoverySessionId] = useState<string | null>(() =>
    typeof window !== "undefined" ? localStorage.getItem(RECOVERY_STORAGE_KEY) : null
  );

  const currentSessionId = sessionIdOf(session);
  const isPasswordRecovery = currentSessionId !== null && currentSessionId === recoverySessionId;

  const isAdmin = user ? adminStatus?.userId === user.id && adminStatus.isAdmin : false;
  const isAdminLoading = user ? adminStatus?.userId !== user.id : false;

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      console.log("[auth] getSession()", { hasSession: !!session, userId: session?.user?.id, error });
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("[auth] onAuthStateChange", { event, hasSession: !!session, userId: session?.user?.id });
      const id = event === "PASSWORD_RECOVERY" ? sessionIdOf(session) : null;
      if (id) {
        console.log("[auth] password recovery session detected");
        localStorage.setItem(RECOVERY_STORAGE_KEY, id);
        setRecoverySessionId(id);
      } else if (event === "SIGNED_OUT") {
        localStorage.removeItem(RECOVERY_STORAGE_KEY);
        setRecoverySessionId(null);
      }
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Keeps other open tabs in step (e.g. recovery completed in one tab).
    const onStorage = (e: StorageEvent) => {
      if (e.key === RECOVERY_STORAGE_KEY) setRecoverySessionId(e.newValue);
    };
    window.addEventListener("storage", onStorage);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Mirrors profiles.role from Supabase. This only drives client-side UI
  // (e.g. showing admin links in the navbar) — RLS/is_admin() on the
  // database is the real security boundary, see AdminGuard.
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        console.log("[auth] profiles role lookup", { userId: user.id, data, error });
        if (cancelled) return;
        setAdminStatus({ userId: user.id, isAdmin: !error && data?.role === "admin" });
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin,
        isAdminLoading,
        isPasswordRecovery,
        clearPasswordRecovery: () => {
          localStorage.removeItem(RECOVERY_STORAGE_KEY);
          setRecoverySessionId(null);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
