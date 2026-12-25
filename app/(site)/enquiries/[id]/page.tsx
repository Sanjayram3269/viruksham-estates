"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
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
  project_slug: string | null;
  status: string;
  created_at: string;
}

export default function CustomerEnquiryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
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

      // Fetch customer record
      const { data: customerData } = await supa
        .from("customers")
        .select("*")
        .or(`id.eq.${user.id},created_by.eq.${user.id}`)
        .single();

      if (!customerData) {
        setError("No customer record found");
        setLoading(false);
        return;
      }

      // Fetch enquiry (RLS ensures only own enquiries are accessible)
      const { data: enquiryData, error: enquiryError } = await supa
        .from("enquiries")
        .select("*")
        .eq("id", params.id as string)
        .eq("customer_id", customerData.id)
        .single();

      if (enquiryError) throw enquiryError;
      setEnquiry(enquiryData);

      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load enquiry");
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
        <p>Loading enquiry…</p>
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="bg-[var(--mist)] text-[var(--charcoal)] p-8 rounded">
        <p>{error || "Enquiry not found"}</p>
        <Link href="/enquiries" className="mt-4 text-[var(--champagne)] hover:underline">Back to enquiries</Link>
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
            <Link href="/enquiries" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">Enquiries</Link>
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--bronze)]">|</span>
            <Link href="/logout" className="text-[var(--charcoal)] hover:text-[var(--champagne)] transition">Logout</Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-5 py-12">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-[var(--charcoal)] mb-6">Enquiry Details</h2>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Reference</p>
              <p className="text-[var(--charcoal)]">{enquiry.id}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                enquiry.status === 'NEW' ? 'bg-blue-100 text-blue-800' :
                enquiry.status === 'CONTACTED' ? 'bg-yellow-100 text-yellow-800' :
                enquiry.status === 'CLOSED' ? 'bg-gray-100 text-gray-800' :
                'bg-green-100 text-green-800'
              }`}>
                {enquiry.status}
              </span>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Submitted</p>
              <p className="text-[var(--charcoal)]">{new Date(enquiry.created_at).toLocaleDateString()}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Type</p>
              <p className="text-[var(--charcoal)]">{enquiry.enquiry_type}</p>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Preferred Contact</p>
              <p className="text-[var(--charcoal)]">{enquiry.preferred_contact}</p>
            </div>

            {enquiry.project_slug && (
              <div>
                <p className="text-sm font-medium text-[var(--muted-stone)]">Project</p>
                <p className="text-[var(--charcoal)]">{enquiry.project_slug}</p>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-[var(--muted-stone)]">Message</p>
              <p className="text-[var(--charcoal)]">{enquiry.message}</p>
            </div>
          </div>

          <div className="mt-6">
            <Link href="/enquiries" className="text-[var(--champagne)] hover:underline">
              ← Back to enquiries
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
