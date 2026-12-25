"use client";

import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock3 } from "lucide-react";
import { useRouter, useParams } from "next/navigation";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  priority: string;
  project_slug: string | null;
  source: string;
  created_at: string;
  // Attribution fields
  first_landing_page: string | null;
  latest_landing_page: string | null;
  referring_url: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  source_category: string | null;
};

type Note = {
  id: string;
  enquiry_id: string;
  body: string;
  created_at: string;
  author_id: string | null;
};

type Activity = {
  id: string;
  target_id: string;
  action: string;
  created_at: string;
};

type ConsentRecord = {
  id: string;
  channel: string;
  purpose: string;
  status: string;
  granted_at: string;
  withdrawn_at: string | null;
  source: string;
  wording_version: string;
};

export default function AdminEnquiryDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [showDuplicate, setShowDuplicate] = useState(false);
  const [existingCustomerName, setExistingCustomerName] = useState("");
  const [existingCustomerPhone, setExistingCustomerPhone] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [newNote, setNewNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const loadEnquiry = useCallback(async () => {
    if (!id) return;
    try {
      const response = await fetch("/api/admin/enquiries?id=" + id, {
        credentials: "include",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Enquiry could not be loaded.");
      setEnquiry(body.enquiry || null);

      // Load consent records
      const consentResponse = await fetch("/api/admin/consent?enquiryId=" + id, {
        credentials: "include",
      });
      const consentBody = await consentResponse.json().catch(() => ({}));
      if (consentResponse.ok) {
        setConsents(consentBody.records || []);
      }

      // Load notes and activity from operations API
      const opsResponse = await fetch("/api/admin/operations?view=crm", {
        credentials: "include",
      });
      const opsBody = await opsResponse.json().catch(() => ({}));
      if (opsResponse.ok) {
        const allNotes = (opsBody.notes || []).filter((n: Note) => n.enquiry_id === id);
        setNotes(allNotes);
        const allActivity = (opsBody.activity || []).filter((a: Activity) => a.target_id === id);
        setActivities(allActivity);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enquiry could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const convertToCustomer = useCallback(async () => {
    if (!enquiry || converting) return;
    setConverting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/enquiries/convert", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiry_id: enquiry.id }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Conversion failed.");

      if (body.converted) {
        setEnquiry({
          id: enquiry.id,
          name: enquiry.name,
          email: enquiry.email,
          phone: enquiry.phone,
          message: enquiry.message,
          status: "CONVERTED",
          priority: enquiry.priority,
          project_slug: enquiry.project_slug,
          source: enquiry.source,
          created_at: enquiry.created_at,
          first_landing_page: enquiry.first_landing_page,
          latest_landing_page: enquiry.latest_landing_page,
          referring_url: enquiry.referring_url,
          utm_source: enquiry.utm_source,
          utm_medium: enquiry.utm_medium,
          utm_campaign: enquiry.utm_campaign,
          utm_content: enquiry.utm_content,
          utm_term: enquiry.utm_term,
          source_category: enquiry.source_category,
        });
        await loadEnquiry();
        router.push("/admin/customers/" + body.customer.id);
      } else if (body.reason && body.customer) {
        setExistingCustomerName(body.customer.full_name || "");
        setExistingCustomerPhone(body.customer.phone || "");
        setShowDuplicate(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setConverting(false);
    }
  }, [enquiry, loadEnquiry]);

  const addNote = useCallback(async () => {
    if (!enquiry || !newNote.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const response = await fetch("/api/admin/operations", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "note", enquiry_id: enquiry.id, body: newNote.trim() }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Note could not be saved.");
      setNewNote("");
      await loadEnquiry();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Note could not be saved.");
    } finally {
      setSavingNote(false);
    }
  }, [enquiry, newNote, savingNote, loadEnquiry]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEnquiry();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadEnquiry]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <span className="animate-spin text-[#625d53]">Loading...</span>
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">
          Enquiry Not Found
        </h1>
        <p className="mt-2 text-stone-600">{error || "The enquiry you requested could not be found."}</p>
        <Button onClick={() => router.push("/admin/enquiries")} variant="secondary" className="mt-4">
          Back to Enquiries
        </Button>
      </div>
    );
  }

  let statusColor = "text-purple-600";
  if (enquiry.status === "NEW") statusColor = "text-green-600";
  else if (enquiry.status === "CONVERTED") statusColor = "text-blue-600";

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/admin/enquiries")}>
            <ArrowLeft size={14} /> Back to Enquiries
          </Button>
        </div>

        <SectionHeading
          eyebrow="ENQUIRY DETAIL"
          title={enquiry.name}
          description={enquiry.email || "No email"}
        />

        {enquiry.status !== "CONVERTED" && (
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded mb-6">
            <h3 className="display-serif text-xl text-[#183327] mb-4">Convert to Customer</h3>
            <p className="text-sm text-[#596b53] mb-4">
              Create a customer record from this enquiry. The customer&apos;s phone number will be used for duplicate detection.
            </p>
            <Button
              onClick={() => convertToCustomer()}
              disabled={converting}
              className="w-full rounded bg-[#174f35] px-4 py-3 text-white mb-3"
            >
              {converting ? "Converting…" : "Convert to Customer"}
            </Button>

            {showDuplicate && existingCustomerName !== "" && (
              <div className="mt-4 p-4 border-l border-[#174f35] bg-[#edf3e5] rounded">
                <p className="font-medium text-[#183327]">Customer already exists</p>
                <p className="text-sm text-[#596b53]">
                  {"A customer with phone " + existingCustomerPhone + " already exists. Link to existing customer? This will update the enquiry status to CONVERTED and associate it with the existing record. No merge will occur."}
                </p>
                <div className="flex gap-3 mt-4">
                  <Button variant="primary" onClick={() => setShowDuplicate(false)}>
                    Link
                  </Button>
                  <Button variant="secondary" onClick={() => setShowDuplicate(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Enquiry Information</h3>
          <div className="grid gap-4">
            <div>
              <p className="text-sm text-[#596b5d]">Name</p>
              <p className="font-medium text-[#183327]">{enquiry.name}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Email</p>
              <p className="font-medium text-[#183327]">{enquiry.email}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Phone</p>
              <p className="font-medium text-[#183327]">{enquiry.phone}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Project</p>
              <p className="font-medium text-[#183327]">
                {enquiry.project_slug || "General enquiry"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Status</p>
              <p className={"font-medium " + statusColor}>{enquiry.status}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Priority</p>
              <p className="font-medium text-[#183327]">{enquiry.priority}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Source</p>
              <p className="font-medium text-[#183327]">{enquiry.source}</p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Created</p>
              <p className="font-medium text-[#183327]">
                {new Date(enquiry.created_at).toLocaleDateString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        {/* Internal Notes */}
        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Internal Notes</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void addNote();
            }}
            className="mb-4"
          >
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add an internal note..."
              maxLength={5000}
              className="w-full border border-[#ded7cb] bg-[#fbf8f2] px-3 py-2.5 text-sm mb-2"
              rows={3}
            />
            <Button
              type="submit"
              disabled={savingNote || !newNote.trim()}
              className="rounded bg-[#174f35] px-4 py-2 text-white"
            >
              {savingNote ? "Saving..." : "Add Note"}
            </Button>
          </form>
          {notes.length === 0 ? (
            <p className="text-sm text-[#625d53]">No internal notes yet.</p>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="border-b border-[#d8d0c3] pb-3">
                  <p className="whitespace-pre-wrap text-sm text-[#172c20]">{note.body}</p>
                  <p className="text-xs text-[#625d53] mt-1">
                    {new Date(note.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>



        {/* Attribution & Lead Source */}
        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Lead Source Attribution</h3>
          {enquiry.source_category || enquiry.utm_source || enquiry.first_landing_page ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-[#596b5d]">Source Category</p>
                <p className="font-medium text-[#183327]">{enquiry.source_category || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">UTM Source</p>
                <p className="font-medium text-[#183327]">{enquiry.utm_source || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">UTM Medium</p>
                <p className="font-medium text-[#183327]">{enquiry.utm_medium || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">UTM Campaign</p>
                <p className="font-medium text-[#183327]">{enquiry.utm_campaign || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">UTM Content</p>
                <p className="font-medium text-[#183327]">{enquiry.utm_content || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">UTM Term</p>
                <p className="font-medium text-[#183327]">{enquiry.utm_term || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">First Landing Page</p>
                <p className="font-medium text-[#183327]">{enquiry.first_landing_page || "—"}</p>
              </div>
              <div>
                <p className="text-sm text-[#596b5d]">Latest Landing Page</p>
                <p className="font-medium text-[#183327]">{enquiry.latest_landing_page || "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-sm text-[#596b5d]">Referring URL</p>
                <p className="font-medium text-[#183327] break-all">{enquiry.referring_url || "—"}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#625d53]">No attribution data available.</p>
          )}
        </div>
        {/* Consent Records */}
        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Consent Records</h3>
          {consents.length === 0 ? (
            <p className="text-sm text-[#625d53]">No consent records.</p>
          ) : (
            <div className="space-y-3">
              {consents.map((cr) => (
                <div key={cr.id} className="border-b border-[#d8d0c3] pb-3">
                  <p className="font-medium text-[#183327]">{cr.channel} — {cr.purpose} — {cr.status}</p>
                  <p className="text-xs text-[#625d53]">
                    Captured: {new Date(cr.granted_at).toLocaleString("en-IN")}
                    {cr.withdrawn_at ? " | Withdrawn: " + new Date(cr.withdrawn_at).toLocaleString("en-IN") : ""}
                  </p>
                  <p className="text-xs text-[#625d53]">Source: {cr.source} | Version: {cr.wording_version}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* Activity Timeline */}
        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Activity Timeline</h3>
          {activities.length === 0 ? (
            <p className="text-sm text-[#625d53]">No activity recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {activities.map((act) => (
                <div key={act.id} className="border-b border-[#d8d0c3] pb-3">
                  <p className="font-medium text-[#183327]">{act.action.replaceAll("_", " ")}</p>
                  <p className="text-xs text-[#625d53]">
                    {new Date(act.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
