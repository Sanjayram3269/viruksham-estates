"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  enquiry_type: string;
  preferred_contact: string;
  project_id: string | null;
  status: string;
  created_at: string;
}

export default function CustomerEnquiriesPage() {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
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

      const { error: profileError } = await supa
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;

      // Fetch customer record
      const { data: customerData } = await supa
        .from("customers")
        .select("*")
        .or(`id.eq.${user.id},created_by.eq.${user.id}`)
        .single();

      if (customerData) {
        // Fetch enquiries linked to this customer
        const { data: enquiryData, error: enquiryError } = await supa
          .from("enquiries")
          .select("*")
          .eq("customer_id", customerData.id)
          .order("created_at", { ascending: false });

        if (enquiryError) throw enquiryError;
        setEnquiries(enquiryData || []);
      }

      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load enquiries");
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
        <p>Loading enquiries…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[var(--mist)] text-[var(--charcoal)] p-8 rounded">
        <p>{error}</p>
        <Link href="/dashboard" className="mt-4 text-[var(--champagne)] hover:underline">Back to dashboard</Link>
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
        <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">My Enquiries</h2>

        {enquiries.length === 0 ? (
          <div className="bg-white rounded-xl p-8 shadow-sm text-center">
            <p className="text-[var(--muted-stone)] mb-4">You haven&apos;t submitted any enquiries yet.</p>
            <Link href="/contact" className="inline-block bg-[var(--champagne)] text-[var(--charcoal)] px-6 py-2 rounded font-medium hover:bg-[var(--bronze)] transition">
              Submit an enquiry
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {enquiries.map((enquiry) => (
              <div key={enquiry.id} className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-[var(--charcoal)] font-medium">
                      {enquiry.project_id ? `Project enquiry` : "General enquiry"}
                    </p>
                    <p className="text-sm text-[var(--muted-stone)]">
                      {new Date(enquiry.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    enquiry.status === 'NEW' ? 'bg-blue-100 text-blue-800' :
                    enquiry.status === 'CONTACTED' ? 'bg-yellow-100 text-yellow-800' :
                    enquiry.status === 'CLOSED' ? 'bg-gray-100 text-gray-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {enquiry.status}
                  </span>
                </div>
                <p className="text-[var(--muted-stone)] text-sm mb-4 line-clamp-2">
                  {enquiry.message}
                </p>
                <Link
                  href={`/enquiries/${enquiry.id}`}
                  className="text-[var(--champagne)] hover:underline text-sm font-medium"
                >
                  View details →
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
