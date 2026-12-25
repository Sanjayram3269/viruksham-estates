"use client";

import { useState } from "react";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit() {
    if (!email.trim()) {
      setIsError(true);
      setMessage("Please enter your email address.");
      return;
    }

    setSending(true);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;

      setIsError(false);
      setMessage(
        "If an account exists for this email, a password reset link has been sent. Please check your inbox.",
      );
    } catch (err: unknown) {
      setIsError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : "Failed to send reset link. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--ivory)] p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Reset Password</h2>

        {message && (
          <div className={isError ? "mb-4 p-3 rounded bg-red-100 text-red-800" : "mb-4 p-3 rounded bg-green-100 text-green-800"}>
            {message}
          </div>
        )}

        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
          <div>
            <label className="block text-sm text-[var(--charcoal)] mb-2" htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full px-4 py-2 border border-[var(--line)] rounded focus:outline-none focus:ring-2 focus:ring-[var(--champagne)]"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-2 px-4 rounded font-medium text-[var(--champagne)] bg-[var(--bronze)] hover:bg-[var(--charcoal)] transition disabled:opacity-50"
          >
            {sending ? "Sending..." : "Send reset link"}
          </button>

          <div className="text-center mt-6">
            <Link href="/login" className="text-[var(--bronze)] hover:underline">
              Already have an account? Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
