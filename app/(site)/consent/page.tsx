"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

interface ConsentRecord {
  id: string;
  customer_id: string | null;
  channel: string;
  purpose: string;
  status: string;
  withdrawn_at: string | null;
  granted_at: string;
  source: string;
  created_at: string;
}

export default function CustomerConsentPage() {
  const router = useRouter();
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasCustomer, setHasCustomer] = useState(false);

  const init = useCallback(async () => {
    try {
      const supa = createBrowserSupabaseClient();
      const { data: { user }, error: authError } = await supa.auth.getUser();

      if (authError || !user) {
        setLoading(false);
        router.push("/login");
        return;
      }

      // Explicit ownership chain: customers.profile_id = auth.uid()
      const { data: customerData } = await supa
        .from("customers")
        .select("id")
        .eq("profile_id", user.id)
        .maybeSingle();

      if (!customerData) {
        setHasCustomer(false);
        setConsents([]);
        setLoading(false);
        return;
      }

      setHasCustomer(true);

      const { data: consentData, error: consentError } = await supa
        .from("consent_records")
        .select("id, customer_id, channel, purpose, status, withdrawn_at, granted_at, source, created_at")
        .eq("customer_id", customerData.id)
        .order("granted_at", { ascending: false });

      if (consentError) throw consentError;
      setConsents((consentData || []) as ConsentRecord[]);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load consent preferences");
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // Initial data load runs async; state updates happen after awaited requests.
    const load = async () => {
      await init();
    };
    void load();
  }, [init]);

  async function handleWithdraw(consentId: string) {
    setError(null);
    try {
      const res = await fetch("/api/consent/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to withdraw consent");
      }
      await init();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to withdraw consent");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading consent preferences…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--ivory)]">
      <nav className="border-b border-[var(--line)]/80 bg-[var(--ivory)]/92 sticky top-0 z-50 backdrop-blur-xl">
        <div className="mx-auto max-w-[1400px] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-[var(--champagne)] font-serif text-xl tracking-wider">Viruksham Estates</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">Dashboard</Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/profile" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">Profile</Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/logout" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">Logout</Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-5 py-12">
        <div className="bg-white rounded-xl p-6 shadow-sm mb-8">
          <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Consent Preferences</h2>
          {hasCustomer ? (
            <p className="text-[var(--muted-stone)]">
              Manage your communication preferences below. You can withdraw consent at any time.
            </p>
          ) : (
            <p className="text-[var(--muted-stone)]">
              No customer record is linked to your account yet.
            </p>
          )}
          {error && <div className="mt-4 p-3 rounded bg-red-100 text-red-800">{error}</div>}
        </div>

        <div className="space-y-4">
          {consents.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center">
              <p className="text-[var(--muted-stone)]">
                No consent records found. You may not have submitted any consent yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {consents.map((consent) => (
                <div key={consent.id} className="bg-white rounded-xl p-6 shadow-sm border">
                  <div className="flex justify-between mb-4">
                    <div>
                      <p className="text-[var(--charcoal)] font-medium">
                        {consent.channel} — {consent.purpose}
                      </p>
                      <p className="text-sm text-[var(--muted-stone)]">
                        {new Date(consent.granted_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium h-fit ${
                      consent.status === "GRANTED" ? "bg-green-100 text-green-800" :
                      consent.status === "WITHDRAWN" ? "bg-red-100 text-red-800" :
                      "bg-gray-100 text-gray-800"
                    }`}>
                      {consent.status}
                    </span>
                  </div>
                  <p className="text-[var(--muted-stone)] text-sm">
                    Source: {consent.source}
                  </p>
                  {consent.status === "GRANTED" && (
                    <button
                      className="mt-2 text-red-600 hover:underline text-sm font-medium"
                      onClick={() => handleWithdraw(consent.id)}
                    >
                      Withdraw Consent
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-sm text-[var(--muted-stone)] mt-6">
          Note: Consent modifications are processed server-side with a full audit trail.
          Direct edits from this page are not permitted for compliance reasons.
        </p>
      </main>
    </div>
  );
}
