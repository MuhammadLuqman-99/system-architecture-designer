"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession, onAuthStateChanged, signOut } from "@/lib/supabase/auth";

const ArchitectureEditor = dynamic(
  () => import("@/components/editor/architecture-editor").then((mod) => mod.ArchitectureEditor),
  {
    ssr: false
  }
);

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;

    void getSession().then((session) => {
      if (!mounted) return;
      setIsAuthenticated(Boolean(session));
      setLoading(false);
    });

    const subscription = onAuthStateChanged((session) => {
      setIsAuthenticated(Boolean(session));
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center text-app-300">
        Checking session...
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen p-8 flex items-center justify-center">
        <section className="panel rounded-xl p-8 max-w-xl w-full space-y-6">
          <header className="space-y-2">
            <p className="uppercase tracking-[0.2em] text-xs text-app-400">System Design Editor</p>
            <h1 className="text-3xl font-semibold text-app-100">Architecture Workflow Designer</h1>
            <p className="text-app-300">
              Build infrastructure diagrams with specialized components, directional flow, versioning,
              and exports.
            </p>
          </header>
          <div className="flex gap-3">
            <Link href="/auth/login" className="btn btn-accent">
              Sign in
            </Link>
            <Link href="/auth/login?mode=signup" className="btn">
              Create account
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="h-screen w-screen overflow-hidden">
      <div className="h-12 border-b border-app-700 px-4 flex items-center justify-between">
        <div className="text-sm text-app-300">Architecture Workflow Designer</div>
        <button className="btn" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
      <ArchitectureEditor />
    </main>
  );
}
