"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const nextParam = searchParams.get("next");
  const next = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/login";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [linkReady, setLinkReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    async function establishRecoverySession() {
      try {
        const supabase = createBrowserSupabaseClient();

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else if (tokenHash) {
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });
          if (verifyError) throw verifyError;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!active) return;

        if (!session) {
          setError("This reset link is invalid or has expired. Request a new link and try again.");
          setLinkReady(false);
        } else {
          setLinkReady(true);
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "This reset link is invalid or has expired. Request a new link and try again.",
        );
        setLinkReady(false);
      } finally {
        if (active) setVerifying(false);
      }
    }

    establishRecoverySession();
    return () => {
      active = false;
    };
  }, [code, tokenHash]);

  async function handleSubmit() {
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) throw updateError;

      setSuccess(true);
      setTimeout(() => {
        router.push(next);
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[var(--ivory)] p-8">
        <div className="max-w-md mx-auto bg-white rounded-xl p-8 shadow-sm">
          <div className="mb-4 p-4 rounded bg-green-100 text-green-800">
            <p>Your password has been updated successfully. You can now sign in with your new password.</p>
          </div>
          <div className="text-center mt-6">
            <Link href="/login" className="text-[var(--bronze)] hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--ivory)] p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Set New Password</h2>

        {verifying ? (
          <p className="text-[var(--charcoal)]">Checking your reset link…</p>
        ) : !linkReady ? (
          <div>
            {error && (
              <div className="mb-4 p-3 rounded bg-red-100 text-red-800">{error}</div>
            )}
            <div className="text-center mt-6">
              <Link href="/forgot-password" className="text-[var(--bronze)] hover:underline">
                Request a new reset link
              </Link>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
          >
            {error && (
              <div className="p-3 rounded bg-red-100 text-red-800">{error}</div>
            )}

            <div>
              <label className="block text-sm text-[var(--charcoal)] mb-2" htmlFor="password">
                New password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full px-4 py-2 border border-[var(--line)] rounded focus:outline-none focus:ring-2 focus:ring-[var(--champagne)]"
              />
            </div>

            <div>
              <label className="block text-sm text-[var(--charcoal)] mb-2" htmlFor="confirm-password">
                Confirm password
              </label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full px-4 py-2 border border-[var(--line)] rounded focus:outline-none focus:ring-2 focus:ring-[var(--champagne)]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 rounded font-medium text-[var(--champagne)] bg-[var(--bronze)] hover:bg-[var(--charcoal)] transition disabled:opacity-50"
            >
              {submitting ? "Updating…" : "Update password"}
            </button>

            <div className="text-center mt-6">
              <Link href="/login" className="text-[var(--bronze)] hover:underline">
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ivory)] flex items-center justify-center"><p>Loading reset link…</p></div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
