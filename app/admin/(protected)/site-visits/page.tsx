"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, CheckCircle2, CircleAlert, Clock3, Filter, LoaderCircle, Users } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";

type Visit = {
  id: string;
  customer_id: string | null;
  project_id: string | null;
  scheduled_at: string;
  assigned_to: string | null;
  status: string;
  feedback: string | null;
  created_at: string;
  customer?: { full_name: string; phone: string | null };
  project?: { title: string; slug: string };
};

type VisitsResponse = {
  error?: unknown;
  visits?: Visit[];
};

function fetchVisits(searchParams: URLSearchParams): Promise<Visit[]> {
  return fetch(`/api/admin/site-visits?${searchParams.toString()}`, { credentials: "include", cache: "no-store" })
    .then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof body.error === "string" ? body.error : "Site visits could not be loaded.");
      }
      return body.visits as Visit[] || [];
    });
}

export default function AdminSiteVisitsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadVisits = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      const data = await fetchVisits(params);
      setVisits(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Site visits could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadVisits();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadVisits]);

  const filteredVisits = visits.filter((visit) => {
    const nameQuery = (visit.customer?.full_name || "").toLowerCase().includes(search.trim().toLowerCase());
    const projectQuery = (visit.project?.title || "").toLowerCase().includes(search.trim().toLowerCase());
    const matchesSearch = nameQuery || projectQuery;

    const matchesStatus = statusFilter === "all" || visit.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <SectionHeading
          eyebrow="SITE VISITS"
          title="Site visit management"
          description="Schedule, track and complete property site visits."
        />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Total visits</p>
            <p className="text-3xl text-[#183327]">{loading ? "—" : visits.length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Upcoming</p>
            <p className="text-3xl text-[#596b5d]">{loading ? "—" : "—"}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Completed</p>
            <p className="text-3xl text-[#28543a]">{loading ? "—" : "—"}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Cancelled</p>
            <p className="text-3xl text-[#746b5d]">{loading ? "—" : "—"}</p>
          </div>
        </div>

        {/* Table */}
        <div className="mt-6 border border-[#e3dcd1] bg-[#fffdf9]">
          <div className="flex items-center justify-between border-b border-[#e3dcd1] p-4 sm:p-5">
            <h2 className="display-serif text-2xl text-[#183327]">Visit catalogue</h2>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                void loadVisits();
              }}
              className="text-xs font-semibold text-[#183327] transition hover:text-[#246b37]"
            >
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#625d53]">
              <LoaderCircle size={18} className="animate-spin mr-2" />
              Loading visit catalogue…
            </div>
          ) : filteredVisits.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece2] text-[#183327]">
                <CalendarDays size={20} />
              </span>
              <h3 className="display-serif mt-4 text-2xl text-[#183327]">No visits yet.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#625d53]">
                Schedule your first site visit. Associate it with a customer and project.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-[#d8d0c3] bg-[#fbf8f2] text-xs uppercase tracking-[.1em] text-[#625d53]">
                    <th className="p-4 text-left">Customer</th>
                    <th className="p-4 text-left">Project</th>
                    <th className="p-4 text-left">Scheduled</th>
                    <th className="p-4 text-left">Status</th>
                    <th className="p-4 text-left">Assigned</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVisits.map((visit) => (
                    <tr key={visit.id} className="text-sm text-[#172c20]">
                      <td className="p-4">
                        {visit.customer?.full_name || "Unassigned customer"}
                      </td>
                      <td className="p-4">
                        {visit.project?.title || "No project"}
                      </td>
                      <td className="p-4">{formatDate(visit.scheduled_at)}</td>
                      <td className="p-4">
                        <span className="inline-flex rounded-full border border-[#dce7d5] bg-[#edf3e5] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#706b60]">
                          {visit.status}
                        </span>
                      </td>
                      <td className="p-4">{visit.assigned_to || "Unassigned"}</td>
                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          onClick={() => router.push(`/admin/site-visits/${visit.id}`)}
                        >
                          View
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() =>
                            window.confirm(
                              `Delete visit for ${visit.customer?.full_name || "customer"}? This cannot be undone.`,
                            ) && router.push("/admin/site-visits")
                          }
                        >
                            Delete
                          </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Form for creating/editing */}
        <div className="mt-8 border border-[#e3dcd1] bg-[#fffdf9] p-6">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Schedule a visit</h3>
          <form className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Customer</label>
              <select className="block w-full rounded-md border border-stone-300 pl-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-800">
                <option value="">Select customer</option>
                {/* Customers would be loaded here */}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Project</label>
              <select className="block w-full rounded-md border border-stone-300 pl-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-800">
                <option value="">Select project</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Scheduled date</label>
              <input type="date" className="block w-full rounded-md border border-stone-300 pl-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-800" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Status</label>
              <select className="block w-full rounded-md border border-stone-300 pl-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-800">
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Assigned to</label>
              <input type="text" className="block w-full rounded-md border border-stone-300 pl-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-800" placeholder="Admin name" />
            </div>
            <Button type="submit" className="w-full">Save visit</Button>
          </form>
        </div>
      </Container>
    </Section>
  );
}
