"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

interface CustomerRecord {
  id: string;
}

interface SiteVisit {
  id: string;
  customer_id: string;
  project_id: string | null;
  scheduled_at: string;
  status: string;
  feedback: string | null;
  created_at: string;
}

interface Project {
  id: string;
  title: string;
  slug: string;
}

export default function CustomerSiteVisitsPage() {
  const router = useRouter();
  const [visits, setVisits] = useState<SiteVisit[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    project_id: "",
    scheduled_date: "",
    scheduled_time: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);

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

      setCustomer(customerData);

      // Fetch site visits
      if (customerData) {
        const { data: visitData, error: visitError } = await supa
          .from("site_visits")
          .select("*")
          .eq("customer_id", customerData.id)
          .order("scheduled_at", { ascending: true });

        if (visitError) throw visitError;
        setVisits(visitData || []);
      }

      // Fetch published projects
      const { data: projectData } = await supa
        .from("projects")
        .select("id, title, slug")
        .eq("is_published", true);

      setProjects(projectData || []);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load site visits");
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void init();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const supa = createBrowserSupabaseClient();
      const { data: { user } } = await supa.auth.getUser();

      if (!user || !customer) {
        setError("Authentication required");
        setSubmitting(false);
        return;
      }

      // Combine date and time
      const scheduledAt = new Date(`${formData.scheduled_date}T${formData.scheduled_time}`);

      if (isNaN(scheduledAt.getTime())) {
        setError("Invalid date or time");
        setSubmitting(false);
        return;
      }

      if (scheduledAt < new Date()) {
        setError("Cannot schedule a visit in the past");
        setSubmitting(false);
        return;
      }

      const { error: insertError } = await supa
        .from("site_visits")
        .insert({
          customer_id: customer.id,
          project_id: formData.project_id || null,
          scheduled_at: scheduledAt.toISOString(),
          status: "SCHEDULED",
        });

      if (insertError) throw insertError;

      setSuccess("Site visit request submitted successfully!");
      setShowForm(false);
      setFormData({ project_id: "", scheduled_date: "", scheduled_time: "" });
      await init();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit site visit request");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(visitId: string) {
    try {
      const supa = createBrowserSupabaseClient();
      const { error } = await supa
        .from("site_visits")
        .update({ status: "CANCELLED" })
        .eq("id", visitId);

      if (error) throw error;
      await init();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to cancel site visit");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading site visits…</p>
      </div>
    );
  }

  if (error && !visits.length) {
    return (
      <div className="bg-[var(--mist)] text-[var(--charcoal)] p-8 rounded">
        <p>{error}</p>
        <Link href="/dashboard" className="mt-4 text-[var(--champagne)] hover:underline">Back to dashboard</Link>
      </div>
    );
  }

  const upcomingVisits = visits.filter(v => new Date(v.scheduled_at) >= new Date() && v.status === 'SCHEDULED');
  const pastVisits = visits.filter(v => new Date(v.scheduled_at) < new Date() || v.status !== 'SCHEDULED');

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
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[var(--charcoal)]">My Site Visits</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-[var(--champagne)] text-[var(--charcoal)] px-6 py-2 rounded font-medium hover:bg-[var(--bronze)] transition"
          >
            {showForm ? "Cancel" : "Request Visit"}
          </button>
        </div>

        {success && (
          <div className="bg-green-50 text-green-800 p-3 rounded mb-4">
            {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-800 p-3 rounded mb-4">
            {error}
          </div>
        )}

        {showForm && (
          <div className="bg-white rounded-xl p-6 shadow-sm mb-6">
            <h3 className="text-lg font-medium text-[var(--charcoal)] mb-4">Request a Site Visit</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                  Project (optional)
                </label>
                <select
                  value={formData.project_id}
                  onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                  className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                  Preferred Date
                </label>
                <input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                  required
                  className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--charcoal)] mb-2">
                  Preferred Time
                </label>
                <input
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                  required
                  className="w-full border rounded border-[var(--line)] px-3 py-2 focus-ring-2 focus-[var(--champagne)]"
                />
              </div>

              <button
                type="submit"
                className="bg-[var(--champagne)] text-[var(--charcoal)] px-6 py-2 rounded font-medium hover:bg-[var(--bronze)] transition"
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Submit Request"}
              </button>
            </form>
          </div>
        )}

        {/* Upcoming Visits */}
        <div className="mb-8">
          <h3 className="text-lg font-medium text-[var(--charcoal)] mb-4">Upcoming Visits</h3>
          {upcomingVisits.length === 0 ? (
            <div className="bg-white rounded-xl p-6 shadow-sm text-center">
              <p className="text-[var(--muted-stone)]">No upcoming site visits scheduled.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingVisits.map((visit) => (
                <div key={visit.id} className="bg-white rounded-xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[var(--charcoal)] font-medium">
                        {visit.project_id ? "Project Visit" : "General Visit"}
                      </p>
                      <p className="text-sm text-[var(--muted-stone)]">
                        {new Date(visit.scheduled_at).toLocaleString()}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      visit.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                      visit.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      visit.status === 'CANCELLED' ? 'bg-gray-100 text-gray-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {visit.status}
                    </span>
                  </div>
                  {visit.feedback && (
                    <p className="text-[var(--muted-stone)] text-sm mb-4">
                      {visit.feedback}
                    </p>
                  )}
                  {visit.status === 'SCHEDULED' && (
                    <button
                      onClick={() => handleCancel(visit.id)}
                      className="text-red-600 hover:underline text-sm font-medium"
                    >
                      Cancel Visit
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Past Visits */}
        <div>
          <h3 className="text-lg font-medium text-[var(--charcoal)] mb-4">Past Visits</h3>
          {pastVisits.length === 0 ? (
            <div className="bg-white rounded-xl p-6 shadow-sm text-center">
              <p className="text-[var(--muted-stone)]">No past site visits.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pastVisits.map((visit) => (
                <div key={visit.id} className="bg-white rounded-xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[var(--charcoal)] font-medium">
                        {visit.project_id ? "Project Visit" : "General Visit"}
                      </p>
                      <p className="text-sm text-[var(--muted-stone)]">
                        {new Date(visit.scheduled_at).toLocaleString()}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      visit.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      visit.status === 'CANCELLED' ? 'bg-gray-100 text-gray-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {visit.status}
                    </span>
                  </div>
                  {visit.feedback && (
                    <p className="text-[var(--muted-stone)] text-sm">
                      {visit.feedback}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
