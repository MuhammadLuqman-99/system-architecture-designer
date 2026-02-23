"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithPassword, signUpWithPassword } from "@/lib/supabase/auth";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function LoginPageContent() {
  const localOnly = process.env.NEXT_PUBLIC_LOCAL_ONLY !== "false";
  const authEnabled = !localOnly && isSupabaseConfigured();
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const isSignup = useMemo(() => modeParam === "signup", [modeParam]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!authEnabled) {
    return (
      <main className="min-h-screen p-6 md:p-8 flex items-center justify-center">
        <section className="panel rounded-2xl p-8 max-w-md w-full space-y-4">
          <h1 className="text-xl font-semibold text-app-100">Auth disabled</h1>
          <p className="text-app-300 text-sm leading-relaxed">
            This deployment is running in local mode. Open the editor directly from the home page.
          </p>
          <Link className="btn btn-accent" href="/">
            Back to editor
          </Link>
        </section>
      </main>
    );
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isSignup) {
        await signUpWithPassword(email, password);
      } else {
        await signInWithPassword(email, password);
      }
      router.push("/");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-6 md:p-8 flex items-center justify-center">
      <section className="panel rounded-2xl p-8 max-w-md w-full space-y-6">
        <header className="space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-app-300">Account Access</p>
          <h1 className="text-2xl font-semibold text-app-100">{isSignup ? "Create account" : "Sign in"}</h1>
          <p className="text-sm text-app-400">
            {isSignup ? "Create an account to sync diagrams across devices." : "Sign in to load your saved cloud diagrams."}
          </p>
        </header>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div>
            <p className="label">Email</p>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <p className="label">Password</p>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>
          {error ? <p className="text-sm text-rose-200 bg-rose-500/10 border border-rose-400/25 rounded-lg px-2.5 py-2">{error}</p> : null}
          <button className="btn btn-accent w-full" type="submit" disabled={loading}>
            {loading ? "Processing..." : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>
        <footer className="text-sm text-app-300">
          {isSignup ? "Already have an account?" : "Need an account?"}{" "}
          <Link className="text-app-100 underline underline-offset-4" href={isSignup ? "/auth/login" : "/auth/login?mode=signup"}>
            {isSignup ? "Sign in" : "Create account"}
          </Link>
        </footer>
      </section>
    </main>
  );
}

function LoginPageFallback() {
  return (
    <main className="min-h-screen p-6 md:p-8 flex items-center justify-center">
      <section className="panel rounded-2xl p-8 max-w-md w-full">
        <p className="text-app-300">Loading...</p>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
