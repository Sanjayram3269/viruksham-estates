"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") || "signup";

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>("Confirming your email address…");

  useEffect(() => {
    let active = true;

    async function confirm() {
      try {
        const supabase = createBrowserSupabaseClient();

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type === "signup" || type === "email" ? "email" : "email",
          });
          if (error) throw error;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!active) return;

        if (!session) {
          setStatus("error");
          setMessage("This confirmation link is invalid or has expired. Sign in or register again to get a new link.");
          return;
        }

        setStatus("success");
        setMessage("Your email address is confirmed. You can now sign in to your account.");
      } catch (err: unknown) {
        if (!active) return;
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "This confirmation link is invalid or has expired. Sign in or register again to get a new link.",
        );
      }
    }

    confirm();
    return () => {
      active = false;
    };
  }, [code, tokenHash, type]);

  return (
    <div className="min-h-screen bg-[var(--ivory)] p-8">
      <div className="max-w-md mx-auto bg-white rounded-xl p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Email Confirmation</h2>
        <div className={status === "error" ? "p-3 rounded bg-red-100 text-red-800" : "p-3 rounded bg-green-100 text-green-800"}>
          {message}
        </div>
        <div className="text-center mt-6 space-y-3">
          <Link href="/login" className="block text-[var(--bronze)] hover:underline">
            Go to sign in
          </Link>
          <Link href="/register" className="block text-[var(--bronze)] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ivory)] flex items-center justify-center"><p>Loading…</p></div>}>
      <ConfirmEmailContent />
    </Suspense>
  );
}
