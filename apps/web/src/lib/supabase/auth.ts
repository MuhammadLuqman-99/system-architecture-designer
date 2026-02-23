import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "./client";

interface AuthSubscription {
  unsubscribe: () => void;
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase auth is disabled in this deployment.");
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  if (error) throw error;
}

export async function signUpWithPassword(email: string, password: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase auth is disabled in this deployment.");
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signUp({
    email,
    password
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthStateChanged(callback: (session: Session | null) => void): AuthSubscription {
  if (!isSupabaseConfigured()) {
    return {
      unsubscribe: () => {
        // no-op when auth is disabled
      }
    };
  }

  const supabase = getSupabaseClient();
  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return subscription;
}

export async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;

  const session = await getSession();
  return session?.access_token ?? null;
}
