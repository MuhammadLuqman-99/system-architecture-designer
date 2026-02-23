"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession, onAuthStateChanged, signOut } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const ArchitectureEditor = dynamic(
  () => import("@/components/editor/architecture-editor").then((mod) => mod.ArchitectureEditor),
  {
    ssr: false
  }
);

export default function HomePage() {
  const localOnly = process.env.NEXT_PUBLIC_LOCAL_ONLY !== "false";
  const authEnabled = !localOnly && isSupabaseConfigured();
  const [loading, setLoading] = useState(authEnabled);
  const [isAuthenticated, setIsAuthenticated] = useState(!authEnabled);
  const [offlineMode, setOfflineMode] = useState(localOnly || !authEnabled);

  useEffect(() => {
    if (!authEnabled) return;

    let mounted = true;

    void getSession()
      .then((session) => {
        if (!mounted) return;
        setIsAuthenticated(Boolean(session));
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setOfflineMode(true);
        setIsAuthenticated(false);
        setLoading(false);
      });

    const subscription = onAuthStateChanged((session) => {
      setIsAuthenticated(Boolean(session));
      if (session) setOfflineMode(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [authEnabled]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <section className="panel rounded-2xl px-6 py-5 text-app-200 text-sm">Checking session...</section>
      </main>
    );
  }

  if (!isAuthenticated && !offlineMode) {
    return (
      <main className="min-h-screen p-6 md:p-8 flex items-center justify-center">
        <section className="panel rounded-2xl p-8 max-w-xl w-full space-y-6">
          <header className="space-y-2">
            <p className="uppercase tracking-[0.2em] text-xs text-app-300">System Design Editor</p>
            <h1 className="text-3xl font-semibold text-app-100">Architecture Workflow Designer</h1>
            <p className="text-app-300 leading-relaxed">
              Build infrastructure diagrams with specialized components, directional flow, versioning,
              and exports.
            </p>
          </header>
          <div className="flex flex-wrap gap-3">
            <Link href="/auth/login" className="btn btn-accent">
              Sign in
            </Link>
            <Link href="/auth/login?mode=signup" className="btn">
              Create account
            </Link>
            <button className="btn" onClick={() => setOfflineMode(true)}>
              Use local mode
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="h-screen w-screen overflow-hidden px-2 pt-2 pb-2">
      <div className="h-12 panel rounded-xl px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-md bg-[linear-gradient(160deg,#4A84AD_0%,#2B5878_100%)]" />
          <div className="text-sm text-app-200">Architecture Workflow Designer</div>
          <span className="text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-full border border-app-700 text-app-400">
            {offlineMode ? "Local mode" : "Cloud mode"}
          </span>
        </div>
        {offlineMode ? null : (
          <button className="btn" onClick={() => void signOut()}>
            Sign out
          </button>
        )}
      </div>
      <ArchitectureEditor />
    </main>
  );
}
