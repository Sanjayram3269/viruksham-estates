"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CheckCircle2, CircleAlert, Clock3, Filter, LoaderCircle, TrendingUp, Users } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useRouter, useParams } from "next/navigation";

type Customer = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  source_enquiry_id: string | null;
  created_at: string;
  updated_at: string;
};

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  created_at: string;
};

type Visit = {
  id: string;
  scheduled_at: string;
  status: string;
  project?: { title: string };
};

type Sale = {
  id: string;
  stage: string;
  agreed_price: number | null;
  project?: { title: string };
};

type Followup = {
  id: string;
  title: string;
  due_date: string;
  status: string;
  notes: string | null;
};

type ActivityLog = {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: string | null;
  created_at: string;
};

export default function AdminCustomerDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCustomer = useCallback(async () => {
    if (!id) return;
    try {
      const response = await fetch(`/api/admin/customers/${id}`, { credentials: "include" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Customer could not be loaded.");
      setCustomer(body.customer || null);
      setEnquiries(Array.isArray(body.enquiries) ? body.enquiries : []);
      setVisits(Array.isArray(body.visits) ? body.visits : []);
      setSales(Array.isArray(body.sales) ? body.sales : []);
      setFollowups(Array.isArray(body.followups) ? body.followups : []);
      setActivityLogs(Array.isArray(body.activityLogs) ? body.activityLogs : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Customer could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCustomer();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCustomer]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <LoaderCircle size={24} className="animate-spin text-[#625d53]" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">
          Customer Not Found
        </h1>
        <p className="mt-2 text-stone-600">{error || "The customer you requested could not be found."}</p>
        <Button onClick={() => router.push("/admin/customers")} variant="secondary" className="mt-4">
          Back to Customers
        </Button>
      </div>
    );
  }

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/customers")}
          >
            <ArrowLeft size={14} /> Back to Customers
          </Button>
        </div>

        <SectionHeading
          eyebrow="CUSTOMER DETAIL"
          title={customer.full_name}
          description={customer.email || customer.phone || "No contact information"}
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
            <h3 className="display-serif text-xl text-[#183327] mb-4">Contact information</h3>
            <div className="space-y-3 text-sm">
              <p><span className="font-medium">Name:</span> {customer.full_name}</p>
              <p><span className="font-medium">Email:</span> {customer.email || "—"}</p>
              <p><span className="font-medium">Phone:</span> {customer.phone || "—"}</p>
              <p><span className="font-medium">Notes:</span> {customer.notes || "No notes"}</p>
              <p><span className="font-medium">Created:</span> {new Date(customer.created_at).toLocaleDateString("en-IN")}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
              <h3 className="display-serif text-xl text-[#183327] mb-4">Linked enquiries ({enquiries.length})</h3>
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#625d53]">No enquiries linked to this customer.</p>
              ) : (
                <div className="space-y-2">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="border-b border-[#d8d0c3] pb-2 text-sm">
                      <p className="font-medium text-[#183327]">{enq.name}</p>
                      <p className="text-xs text-[#625d53]">{enq.status} · {new Date(enq.created_at).toLocaleDateString("en-IN")}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
              <h3 className="display-serif text-xl text-[#183327] mb-4">Site visits ({visits.length})</h3>
              {visits.length === 0 ? (
                <p className="text-sm text-[#625d53]">No site visits scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {visits.map((v) => (
                    <div key={v.id} className="border-b border-[#d8d0c3] pb-2 text-sm">
                      <p className="font-medium text-[#183327]">{v.project?.title || "No project"}</p>
                      <p className="text-xs text-[#625d53]">{v.status} · {new Date(v.scheduled_at).toLocaleDateString("en-IN")}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
              <h3 className="display-serif text-xl text-[#183327] mb-4">Follow-ups ({followups.length})</h3>
              {followups.length === 0 ? (
                <p className="text-sm text-[#625d53]">No follow-ups scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {followups.map((f) => (
                    <div key={f.id} className="border-b border-[#d8d0c3] pb-2 text-sm">
                      <p className="font-medium text-[#183327]">{f.title}</p>
                      <p className="text-xs text-[#625d53]">
                        {f.status} · Due {new Date(f.due_date).toLocaleDateString("en-IN")}
                        {f.notes ? ` · ${f.notes}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
              <h3 className="display-serif text-xl text-[#183327] mb-4">Activity Timeline ({activityLogs.length})</h3>
              {activityLogs.length === 0 ? (
                <p className="text-sm text-[#625d53]">No activity recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="border-b border-[#d8d0c3] pb-2 text-sm">
                      <p className="font-medium text-[#183327]">{log.action.replaceAll("_", " ")}</p>
                      <p className="text-xs text-[#625d53]">
                        {new Date(log.created_at).toLocaleString("en-IN")}
                        {log.target_table && log.target_table !== "customers" ? ` · ${log.target_table}` : ""}
                      </p>
                      {log.metadata && (
                        <p className="text-xs text-[#625d53] mt-1">{log.metadata}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6">
              <h3 className="display-serif text-xl text-[#183327] mb-4">Sales ({sales.length})</h3>
              {sales.length === 0 ? (
                <p className="text-sm text-[#625d53]">No sales records.</p>
              ) : (
                <div className="space-y-2">
                  {sales.map((s) => (
                    <div key={s.id} className="border-b border-[#d8d0c3] pb-2 text-sm">
                      <p className="font-medium text-[#183327]">{s.project?.title || "No project"}</p>
                      <p className="text-xs text-[#625d53]">{s.stage} · {s.agreed_price ? `₹${s.agreed_price.toLocaleString()}` : "No value"}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
