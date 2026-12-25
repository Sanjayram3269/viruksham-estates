"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Call server-side registration API (transactional profile + customer creation)
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          fullName,
          phone,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed");
      }

      // Registration successful — establish authenticated session
      // The API route created the auth user; now sign in with the same credentials
      // to establish a browser session cookie.
      const supa = (await import("@/lib/supabase/browser")).createBrowserSupabaseClient();
      const { error: signInError } = await supa.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Auth user exists but session not established.
        // User can sign in manually; registration itself succeeded.
        console.warn("Auto sign-in failed after registration:", signInError.message);
      }

      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ivory)] flex items-center justify-center p-8">
      <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-lg">
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Create Account</h2>
        {error && (
          <div className="bg-[var(--mist)] text-[var(--charcoal)] p-3 rounded mb-4">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
              Full name
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
            />
          </div>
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
              Phone
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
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
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-sm text-[var(--muted-stone)]">
          Already have an account? <Link href="/login" className="font-medium text-[var(--champagne)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}