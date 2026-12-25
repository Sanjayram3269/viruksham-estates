"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { ConsentWithdrawal } from "@/components/consent/consent-withdrawal";

interface ProfileRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
}

interface CustomerRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
}

interface ConsentRecord {
  id: string;
  channel: "EMAIL" | "WHATSAPP";
  purpose: "TRANSACTIONAL" | "MARKETING";
  status: string;
  granted_at: string | null;
}

export default function ProfilePage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [consentRecords, setConsentRecords] = useState<ConsentRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function init() {
    try {
      const supa = createBrowserSupabaseClient();

      const { data: { user }, error: authError } = await supa.auth.getUser();

      if (authError || !user) {
        setLoading(false);
        router.push("/login");
        return;
      }

      const { data: profileData, error: profileError } = await supa
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Fetch customer record via profile_id (explicit ownership, never created_by)
      const { data: customerData, error: customerError } = await supa
        .from("customers")
        .select("*")
        .eq("profile_id", user.id)
        .single();

      if (customerError) {
        setCustomer(null);
      } else {
        setCustomer(customerData);

        // Fetch consent records for this customer
        const { data: consents } = await supa
          .from("consent_records")
          .select("*")
          .eq("customer_id", customerData.id)
          .order("granted_at", { ascending: false });

        if (consents) {
          setConsentRecords(consents);
        }
      }

      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void init();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const supa = createBrowserSupabaseClient();
      const { data: { user } } = await supa.auth.getUser();

      if (!user) {
        setSaving(false);
        return;
      }

      const updates: Record<string, string> = {};
      if (profile?.full_name) updates.full_name = profile.full_name;

      if (Object.keys(updates).length > 0) {
        const { error } = await supa
          .from("profiles")
          .update(updates)
          .eq("id", user.id);

        if (error) throw error;
      }

      // Update phone via profile_id ownership
      if (customer?.phone) {
        const { error } = await supa
          .from("customers")
          .update({ phone: customer.phone })
          .eq("profile_id", user.id);

        if (error) throw error;
      }

      await init();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  // Refresh consent records after withdrawal
  function handleConsentWithdrawn() {
    void init();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading profile…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[var(--mist)] text-[var(--charcoal)] p-8 rounded">
        <p>{error}</p>
        <Link href="/" className="mt-4 text-[var(--champagne)] hover:underline">Back home</Link>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-[var(--mist)] text-[var(--charcoal)] p-8 rounded">
        <p>Please sign in to view your profile.</p>
        <Link href="/login" className="mt-4 font-medium text-[var(--champagne)] hover:underline">
          Sign in
        </Link>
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
            <Link href="/" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">
              Home
            </Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/dashboard" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">
              Dashboard
            </Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/logout" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">
              Logout
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-5 py-12">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">My Profile</h2>
          {error && (
            <div className="bg-[var(--mist)] text-[var(--charcoal)] p-3 rounded mb-4">
              {error}
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                Full name
              </label>
              <input
                value={profile?.full_name || ""}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                Email
              </label>
              <input
                value={profile?.email || ""}
                disabled
                className="w-full border rounded border-[var(--line)] px-3 py-2 bg-gray-100"
              />
            </div>
            {customer && (
              <div>
                <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                  Phone
                </label>
                <input
                  value={customer?.phone || ""}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                Role
              </label>
              <input
                value={profile?.role || ""}
                disabled
                className="w-full border rounded border-[var(--line)] px-3 py-2 bg-gray-100"
              />
            </div>
            <button
              type="submit"
              className="bg-[var(--champagne)] text-[var(--charcoal)] px-6 py-2 rounded font-medium hover:bg-[var(--bronze)] transition"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>

          {/* Consent Management Section */}
          {customer && consentRecords.length > 0 && (
            <div className="mt-8 border-t border-[var(--line)] pt-6">
              <h3 className="text-xl font-bold text-[var(--charcoal)] mb-4">Consent Preferences</h3>
              <p className="text-sm text-[var(--muted-stone)] mb-4">
                Manage your consent preferences. Withdrawal will be recorded with an audit trail.
              </p>
              <div className="space-y-4">
                {consentRecords.map((consent) => (
                  <div key={consent.id} className="border rounded p-4">
                    <div className="flex justify-between items-center mb-2">
                      <div>
                        <p className="font-medium text-[var(--charcoal)]">
                          {consent.channel} — {consent.purpose}
                        </p>
                        <p className="text-sm text-[var(--muted-stone)]">
                          Status: <span className={consent.status === "GRANTED" ? "text-green-600" : "text-red-600"}>{consent.status}</span>
                          {consent.granted_at && ` (granted ${new Date(consent.granted_at).toLocaleDateString()})`}
                        </p>
                      </div>
                      {consent.status === "GRANTED" && (
                        <ConsentWithdrawal
                          consentId={consent.id}
                          channel={consent.channel}
                          purpose={consent.purpose}
                          onWithdrawn={handleConsentWithdrawn}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}