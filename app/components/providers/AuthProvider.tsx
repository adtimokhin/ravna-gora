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
  // True while the current session came from a password-recovery email link
  // (i.e. a Supabase PASSWORD_RECOVERY auth event) and hasn't been resolved
  // yet. Drives showing SetNewPasswordPane instead of the normal account
  // view. Persisted in sessionStorage so it survives a page reload mid-flow,
  // and cleared on SIGNED_IN/SIGNED_OUT so a later, unrelated session in the
  // same tab can never inherit it.
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
};

const RECOVERY_STORAGE_KEY = "sb-password-recovery";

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
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(RECOVERY_STORAGE_KEY) === "1"
  );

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
      if (event === "PASSWORD_RECOVERY") {
        console.log("[auth] password recovery session detected");
        setIsPasswordRecovery(true);
        sessionStorage.setItem(RECOVERY_STORAGE_KEY, "1");
      } else if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        // A real sign-in/sign-out (as opposed to the recovery session itself,
        // or a token refresh) means whatever recovery flow was in flight is
        // over — don't let it leak into whichever session follows.
        setIsPasswordRecovery(false);
        sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
      }
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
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
          setIsPasswordRecovery(false);
          sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
