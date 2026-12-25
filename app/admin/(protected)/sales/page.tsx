"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CheckCircle2, CircleAlert, Clock3, Filter, LoaderCircle, TrendingUp, Users } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";

type Sale = {
  id: string;
  customer_id: string;
  project_id: string;
  stage: string;
  agreed_price: number | null;
  booking_date: string | null;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  customer?: { full_name: string; phone: string | null; email: string | null };
  project?: { title: string; slug: string };
};

type SalesResponse = {
  error?: unknown;
  sales?: Sale[];
};

function fetchSales(): Promise<Sale[]> {
  return fetch("/api/admin/sales", { credentials: "include", cache: "no-store" })
    .then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof body.error === "string" ? body.error : "Sales could not be loaded.");
      }
      return body.sales as Sale[] || [];
    });
}

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "BOOKED", "CLOSED_WON", "CLOSED_LOST"];

export default function AdminSalesPage() {
  const router = useRouter();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");

  const loadSales = useCallback(async () => {
    try {
      const data = await fetchSales();
      setSales(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sales could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSales();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSales]);

  const filteredSales = sales.filter((sale) => {
    const nameQuery = (sale.customer?.full_name || "").toLowerCase().includes(search.trim().toLowerCase());
    const projectQuery = (sale.project?.title || "").toLowerCase().includes(search.trim().toLowerCase());
    const matchesSearch = nameQuery || projectQuery;

    const matchesStage = stageFilter === "all" || sale.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatCurrency(value: number | null): string {
    if (value === null) return "—";
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
  }

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <SectionHeading
          eyebrow="SALES PIPELINE"
          title="Sales pipeline"
          description="Track leads, opportunities and conversions."
        />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Total opportunities</p>
            <p className="text-3xl text-[#183327]">{loading ? "—" : sales.length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Won</p>
            <p className="text-3xl text-[#28543a]">{loading ? "—" : sales.filter((s) => s.stage === "CLOSED_WON").length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">In progress</p>
            <p className="text-3xl text-[#596b5d]">{loading ? "—" : sales.filter((s) => !["CLOSED_WON", "CLOSED_LOST"].includes(s.stage)).length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Lost</p>
            <p className="text-3xl text-[#746b5d]">{loading ? "—" : sales.filter((s) => s.stage === "CLOSED_LOST").length}</p>
          </div>
        </div>

        {/* Pipeline stages */}
        <div className="mt-6 border border-[#e3dcd1] bg-[#fffdf9]">
          <div className="flex items-center justify-between border-b border-[#e3dcd1] p-4 sm:p-5">
            <h2 className="display-serif text-2xl text-[#183327]">Opportunity catalogue</h2>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                void loadSales();
              }}
              className="text-xs font-semibold text-[#183327] transition hover:text-[#246b37]"
            >
              Refresh
            </Button>
          </div>

          {/* Stage filter */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#e3dcd1] p-4 sm:p-5">
            <Filter size={15} className="text-[#625d53]" />
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              aria-label="Stage filter"
              className="min-h-11 border border-[#ded7cb] bg-[#fbf8f2] px-3 text-xs font-semibold text-[#183327] outline-none"
            >
              <option value="all">All stages</option>
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>{stage}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#625d53]">
              <LoaderCircle size={18} className="animate-spin mr-2" />
              Loading sales pipeline…
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece2] text-[#183327]">
                <TrendingUp size={20} />
              </span>
              <h3 className="display-serif mt-4 text-2xl text-[#183327]">No opportunities yet.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#625d53]">
                Sales opportunities appear here when leads are qualified and associated with customers and projects.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-[#d8d0c3] bg-[#fbf8f2] text-xs uppercase tracking-[.1em] text-[#625d53]">
                    <th className="p-4 text-left">Customer</th>
                    <th className="p-4 text-left">Project</th>
                    <th className="p-4 text-left">Stage</th>
                    <th className="p-4 text-left">Value</th>
                    <th className="p-4 text-left">Created</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((sale) => (
                    <tr key={sale.id} className="text-sm text-[#172c20]">
                      <td className="p-4">
                        {sale.customer?.full_name || "Unknown customer"}
                      </td>
                      <td className="p-4">
                        {sale.project?.title || "No project"}
                      </td>
                      <td className="p-4">
                        <span className="inline-flex rounded-full border border-[#dce7d5] bg-[#edf3e5] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#706b60]">
                          {sale.stage}
                        </span>
                      </td>
                      <td className="p-4">{formatCurrency(sale.agreed_price)}</td>
                      <td className="p-4">{formatDate(sale.created_at)}</td>
                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          onClick={() => router.push(`/admin/sales/${sale.id}`)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Empty state guidance */}
        <p className="mt-4 text-sm text-[#625d53]">
          Sales opportunities are created when leads are qualified and associated with customers and projects.
          Use the stage filter to track progress through the pipeline.
        </p>
      </Container>
    </Section>
  );
}
