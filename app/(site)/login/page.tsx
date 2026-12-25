"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supa = createBrowserSupabaseClient();
      const { error } = await supa.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ivory)] flex items-center justify-center p-8">
      <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-lg">
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Sign In</h2>
        {error && (
          <div className="bg-[var(--mist)] text-[var(--charcoal)] p-3 rounded mb-4">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
              Email
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
              Password
            </label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
              className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--champagne)] text-[var(--charcoal)] py-2 rounded font-medium hover:bg-[var(--bronze)] transition"
            disabled={loading}
          >
            {loading ? "Sign in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-sm text-[var(--muted-stone)]">
          New to Viruksham Estates? <Link href="/register" className="font-medium text-[var(--champagne)] hover:underline">
            Create account
          </Link>
        </p>
        <p className="mt-2 text-sm text-[var(--muted-stone)]">
          <Link href="/forgot-password" className="font-medium text-[var(--champagne)] hover:underline">
            Forgot password?
          </Link>
        </p>
      </div>
    </div>
  );
}