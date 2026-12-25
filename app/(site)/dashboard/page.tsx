"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

interface ProfileRecord {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
}

interface CustomerRecord {
  id: string;
  phone: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function init() {
    try {
      const supa = createBrowserSupabaseClient();
      const { data: { user }, error: authError } = await supa.auth.getUser();

      if (authError || !user) {
        setLoading(false);
        router.push("/login");
        return;
      }

      // Fetch profile
      const { data: profileData, error: profileError } = await supa
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Fetch customer record linked via id or created_by
      // Self-registered: customers.id = auth.uid()
      // Admin-created with linkage: customers.created_by = auth.uid()
      const { data: customerData, error: customerError } = await supa
        .from("customers")
        .select("*")
        .or(`id.eq.${user.id},created_by.eq.${user.id}`)
        .single();

      if (customerError) {
        setCustomer(null);
      } else {
        setCustomer(customerData);
      }

      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void init();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading dashboard…</p>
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
        <p>Please sign in to view your dashboard.</p>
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
            <Link href="/profile" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">
              Profile
            </Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/logout" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">
              Logout
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-5 py-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Customer Profile Card */}
          {customer ? (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-[var(--charcoal)] font-medium mb-4">My Profile</h3>
              <p className="text-[var(--muted-stone)] mb-2"><strong>Full name:</strong> {profile.full_name}</p>
              <p className="text-[var(--muted-stone)] mb-2"><strong>Email:</strong> {profile.email}</p>
              <p className="text-[var(--muted-stone)] mb-2"><strong>Role:</strong> {profile.role}</p>
              {customer.phone && (
                <p className="text-[var(--muted-stone)] mb-2"><strong>Phone:</strong> {customer.phone}</p>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-[var(--charcoal)] font-medium mb-4">My Profile</h3>
              <p className="text-[var(--muted-stone)]">
                No customer record found. Your account may have been created by an admin.
                Contact our team if you need to update your details.
              </p>
            </div>
          )}

          {/* Enquiries Summary */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-[var(--charcoal)] font-medium mb-4">My Enquiries</h3>
            <p className="text-[var(--muted-stone)] mb-4">
              Track your enquiry status and history.
            </p>
            <Link
              href="/enquiries"
              className="text-[var(--champagne)] hover:underline text-sm font-medium"
            >
              View enquiries →
            </Link>
          </div>

          {/* Site Visits Summary */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-[var(--charcoal)] font-medium mb-4">My Site Visits</h3>
            <p className="text-[var(--muted-stone)] mb-4">
              View and manage your site visit bookings.
            </p>
            <Link
              href="/site-visits"
              className="text-[var(--champagne)] hover:underline text-sm font-medium"
            >
              View site visits →
            </Link>
          </div>

          {/* Projects */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-[var(--charcoal)] font-medium mb-4">Projects</h3>
            <p className="text-[var(--muted-stone)] mb-4">
              Explore available properties and unit information.
            </p>
            <Link
              href="/projects"
              className="text-[var(--champagne)] hover:underline text-sm font-medium"
            >
              View projects →
            </Link>
          </div>

          {/* Consent */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-[var(--charcoal)] font-medium mb-4">Consent Preferences</h3>
            <p className="text-[var(--muted-stone)] mb-4">
              Manage your communication preferences.
            </p>
            <Link
              href="/consent"
              className="text-[var(--champagne)] hover:underline text-sm font-medium"
            >
              Manage consent →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}