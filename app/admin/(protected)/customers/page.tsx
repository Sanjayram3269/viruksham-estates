"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Building2, CheckCircle2, CircleAlert, Clock3, Filter, LoaderCircle, Users, Trash2 } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

type Customer = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  source_enquiry_id: string | null;
  created_at: string;
  project_id: string | null;
};

type CustomersResponse = {
  error?: unknown;
  customers?: Customer[];
};

function fetchCustomers(): Promise<Customer[]> {
  return fetch("/api/admin/customers", { credentials: "include", cache: "no-store" })
    .then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof body.error === "string" ? body.error : "Customers could not be loaded.");
      }
      return body.customers as Customer[] || [];
    });
}

export default function AdminCustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const loadCustomers = useCallback(async () => {
    try {
      const data = await fetchCustomers();
      setCustomers(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Customers could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCustomers();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCustomers = customers.filter((customer) => {
    const nameQuery = customer.full_name.toLowerCase().includes(search.trim().toLowerCase());
    const emailQuery = customer.email?.toLowerCase().includes(search.trim().toLowerCase()) ?? false;
    const phoneQuery = customer.phone?.toLowerCase().includes(search.trim().toLowerCase()) ?? false;
    const matchesSearch = nameQuery || emailQuery || phoneQuery;

    const matchesFilter = filter === "all" || filter === "with-project" ? Boolean(customer.project_id) : !Boolean(customer.project_id);
    return matchesSearch && matchesFilter;
  });

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <SectionHeading
          eyebrow="CUSTOMER CRM"
          title="Customer records"
          description="Qualified leads and existing buyers tracked by administrators."
        />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Total customers</p>
            <p className="text-3xl text-[#183327]">{loading ? "—" : customers.length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">With project</p>
            <p className="text-3xl text-[#28543a]">{loading ? "—" : filteredCustomers.length}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">Active</p>
            <p className="text-3xl text-[#596b5d]">{loading ? "—" : "—"}</p>
          </div>
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4">
            <p className="editorial-kicker text-[#246b37]">New this month</p>
            <p className="text-3xl text-[#8c7046]">{loading ? "—" : "—"}</p>
          </div>
        </div>

        {/* Table */}
        <div className="mt-6 border border-[#e3dcd1] bg-[#fffdf9]">
          <div className="flex items-center justify-between border-b border-[#e3dcd1] p-4 sm:p-5">
            <h2 className="display-serif text-2xl text-[#183327]">Customer catalogue</h2>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                void loadCustomers();
              }}
              className="text-xs font-semibold text-[#183327] transition hover:text-[#246b37]"
            >
              Refresh
            </Button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#625d53]">
              <LoaderCircle size={18} className="animate-spin mr-2" />
              Loading customer catalogue…
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece2] text-[#183327]">
                <Users size={20} />
              </span>
              <h3 className="display-serif mt-4 text-2xl text-[#183327]">No customers yet.</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#625d53]">
                Customer records appear here when enquiries are qualified. Add your first customer record.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-[#d8d0c3] bg-[#fbf8f2] text-xs uppercase tracking-[.1em] text-[#625d53]">
                    <th className="p-4 text-left">Name</th>
                    <th className="p-4 text-left">Email</th>
                    <th className="p-4 text-left">Phone</th>
                    <th className="p-4 text-left">Source</th>
                    <th className="p-4 text-left">Project</th>
                    <th className="p-4 text-left">Created</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="text-sm text-[#172c20]">
                      <td className="p-4">{customer.full_name}</td>
                      <td className="p-4">{customer.email || "—"}</td>
                      <td className="p-4">{customer.phone || "—"}</td>
                      <td className="p-4">
                        {customer.source_enquiry_id ? "Enquiry" : "New record"}
                      </td>
                      <td className="p-4">
                        {customer.project_id ? "Linked project" : "No project"}
                      </td>
                      <td className="p-4">{formatDate(customer.created_at)}</td>
                      <td className="p-4 text-right">
                        <Button
                          variant="ghost"
                          onClick={() => router.push(`/admin/customers/${customer.id}`)}
                        >
                          View
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={async () => {
                            if (!window.confirm(`Delete customer “${customer.full_name}”? This cannot be undone.`)) return;
                            try {
                              const response = await fetch("/api/admin/customers", {
                                method: "DELETE",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: customer.id }),
                              });
                              if (!response.ok) throw new Error("Could not delete customer.");
                              await loadCustomers();
                            } catch (err) {
                              alert(err instanceof Error ? err.message : "Could not delete customer.");
                            }
                          }}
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

        {/* Empty state guidance */}
        <p className="mt-4 text-sm text-[#625d53]">
          Customer records are created when enquiries are qualified. Use the enquiry status
          update workflow to assign a priority and source, then create a customer record
          linked to the enquiry.
        </p>
      </Container>
    </Section>
  );
}
