"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithPassword, signUpWithPassword } from "@/lib/supabase/auth";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const isSignup = useMemo(() => modeParam === "signup", [modeParam]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
    <main className="min-h-screen p-8 flex items-center justify-center">
      <section className="panel rounded-xl p-8 max-w-md w-full space-y-6">
        <header className="space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-app-400">Account Access</p>
          <h1 className="text-2xl font-semibold text-app-100">{isSignup ? "Create account" : "Sign in"}</h1>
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
          {error ? <p className="text-sm text-red-300">{error}</p> : null}
          <button className="btn btn-accent w-full" type="submit" disabled={loading}>
            {loading ? "Processing..." : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>
        <footer className="text-sm text-app-300">
          {isSignup ? "Already have an account?" : "Need an account?"}{" "}
          <Link className="text-app-100" href={isSignup ? "/auth/login" : "/auth/login?mode=signup"}>
            {isSignup ? "Sign in" : "Create account"}
          </Link>
        </footer>
      </section>
    </main>
  );
}
