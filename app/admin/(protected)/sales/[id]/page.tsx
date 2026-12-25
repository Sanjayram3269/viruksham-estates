"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useRouter, useParams } from "next/navigation";
import { usePathname } from "next/navigation";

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

type SaleStage = "LEAD" | "NEGOTIATION" | "BOOKED" | "CLOSED_WON" | "CLOSED_LOST";

type SaleDetail = Sale & {
  previous_stage?: string;
  stage_changed_at?: string;
};

export default function AdminSalesDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [newStage, setNewStage] = useState<SaleStage | null>(null);
  const [stageReason, setStageReason] = useState("");
  const [showStageModal, setShowStageModal] = useState(false);
  const [showWonLostModal, setShowWonLostModal] = useState(false);
  const [wonLostReason, setWonLostReason] = useState("");
  const pathname = usePathname();

  const loadSale = useCallback(async () => {
    if (!id) return;
    try {
      const response = await fetch(`/api/admin/sales/${id}`, {
        credentials: "include",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Sale could not be loaded.");
      setSale(body.sale || null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sale could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSale();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSale]);

  // Valid stage transitions
  const validTransitions: Record<SaleStage, SaleStage[]> = {
    LEAD: ["NEGOTIATION", "CLOSED_LOST"],
    NEGOTIATION: ["BOOKED", "CLOSED_LOST"],
    BOOKED: ["CLOSED_WON", "CLOSED_LOST"],
    CLOSED_WON: [],
    CLOSED_LOST: [],
  };

  const canTransitionTo = (from: SaleStage | null, to: SaleStage | null): boolean => {
    if (!from || !to) return false;
    const allowed = validTransitions[from];
    if (!allowed) return false;
    return allowed.includes(to);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <span className="animate-spin text-[#625d53]" /> Loading...
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">
          Sale Not Found
        </h1>
        <p className="mt-2 text-stone-600">{error || "The sale you requested could not be found."}</p>
        <Button onClick={() => router.push("/admin/sales")} variant="secondary" className="mt-4">
          Back to Sales Pipeline
        </Button>
      </div>
    );
  }

  // Show stage change modal if we can transition
  const canChangeStage = canTransitionTo(sale.stage as SaleStage, newStage || null);

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/sales")}
          >
            <ArrowLeft size={14} /> Back to Sales Pipeline
          </Button>
        </div>

        <SectionHeading
          eyebrow="SALE DETAIL"
          title={sale.customer?.full_name || "Sale"}
          description={sale.project?.title || "No project"}
        />

        {/* Sale details */}
        <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded mb-8">
          <h3 className="display-serif text-xl text-[#183327] mb-4">Sale Information</h3>
          <div className="grid gap-4">
            <div>
              <p className="text-sm text-[#596b5d]">Customer</p>
              <p className="font-medium text-[#183327]">
                {sale.customer?.full_name || "Unknown customer"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Project</p>
              <p className="font-medium text-[#183327]">
                {sale.project?.title || "No project"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Stage</p>
              <p className={
                sale.stage === "CLOSED_WON"
                  ? "font-medium text-green-600"
                  : sale.stage === "CLOSED_LOST"
                  ? "font-medium text-red-600"
                  : "font-medium text-purple-600"
              }>
                {sale.stage}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Value</p>
              <p className="font-medium text-[#183327]">
                {sale.agreed_price
                  ? `₹${sale.agreed_price.toLocaleString()}`
                  : "No value recorded"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Booking date</p>
              <p className="font-medium text-[#183327]">
                {sale.booking_date ? new Date(sale.booking_date).toLocaleDateString("en-IN") : "Not recorded"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Assigned to</p>
              <p className="font-medium text-[#183327]">
                {sale.assigned_to ? "Assigned" : "Unassigned"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#596b5d]">Created</p>
              <p className="font-medium text-[#183327]">
                {new Date(sale.created_at).toLocaleDateString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        {/* Stage transition section */}
        {sale.stage !== "CLOSED_WON" && sale.stage !== "CLOSED_LOST" && (
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded mb-8">
            <h3 className="display-serif text-xl text-[#183327] mb-4">Change Stage</h3>
            <p className="text-sm text-[#596b53] mb-4">
              Select the next stage for this opportunity.
            </p>
            <select
              onChange={(e) => setNewStage(e.target.value as SaleStage)}
              className="border rounded w-full py-2 px-3 text-sm mb-4"
            >
              <option value="">Select next stage</option>
              {sale.stage === "LEAD" && (
                <>
                  <option value="NEGOTIATION">NEGOTIATION</option>
                  <option value="CLOSED_LOST">CLOSED_LOST</option>
                </>
              )}
              {sale.stage === "NEGOTIATION" && (
                <>
                  <option value="BOOKED">BOOKED</option>
                  <option value="CLOSED_LOST">CLOSED_LOST</option>
                </>
              )}
              {sale.stage === "BOOKED" && (
                <>
                  <option value="CLOSED_WON">CLOSED_WON</option>
                  <option value="CLOSED_LOST">CLOSED_LOST</option>
                </>
              )}
            </select>
            {canChangeStage && (
              <div className="mt-3">
                <p className="text-xs text-green-600">
                  Valid transition from {sale.stage}
                </p>
                <Button
                  variant="primary"
                  onClick={() => setShowStageModal(true)}
                  className="mt-2 rounded bg-[#174f35] px-4 py-3 text-white"
                >
                  Update stage
                </Button>
              </div>
            )}
            {!canChangeStage && (
              <p className="mt-2 text-xs text-red-500">
                Invalid transition from {sale.stage}
              </p>
            )}
          </div>
        )}

        {/* Won/Lost modal */}
        {sale.stage !== "CLOSED_WON" && sale.stage !== "CLOSED_LOST" && (
          <Button
            variant="outline"
            onClick={() => setShowWonLostModal(true)}
            className="mb-4 rounded border px-4 py-3 text-stone-700"
          >
            Mark as Won/Lost
          </Button>
        )}

        {showWonLostModal && (
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-6 rounded mb-6">
            <h3 className="display-serif text-xl text-[#183327] mb-4">Mark as Won/Lost</h3>
            <p className="text-sm text-[#596b53] mb-4">
              Select the outcome and provide a reason.
            </p>
            <select
              onChange={(e) => setWonLostReason(e.target.value)}
              className="border rounded w-full py-2 px-3 text-sm mb-4"
            >
              <option value="">Select outcome</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
            <div className="mt-4">
              <label className="text-sm text-[#596b5d]">
                Reason (optional)
                <textarea
                  value={wonLostReason}
                  onChange={(e) => setWonLostReason(e.target.value)}
                  rows={3}
                  className="border rounded w-full py-2 px-3 text-sm"
                />
              </label>
            </div>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowWonLostModal(false)}
                className="rounded border px-4 py-3 text-stone-700"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => updateSaleOutcome("lost")}
                disabled={wonLostReason.trim() === "" && sale.stage !== "CLOSED_LOST"}
              >
                Mark as Lost
              </Button>
              <Button
                variant="primary"
                onClick={() => updateSaleOutcome("won")}
                disabled={wonLostReason.trim() === ""}
              >
                Mark as Won
              </Button>
            </div>
          </div>
        )}

        {/* Notes section */}
        {sale.notes && (
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4 rounded mb-6">
            <p className="text-sm text-[#596b53] mb-1">Notes</p>
            <p className="whitespace-pre-wrap text-sm">{sale.notes}</p>
          </div>
        )}

        {/* Stage history */}
        {sale.previous_stage && sale.stage_changed_at && (
          <div className="border border-[#e3dcd1] bg-[#fffdf9] p-4 rounded mb-6">
            <p className="text-sm text-[#596b53] mb-1">Previous stage</p>
            <p className="font-medium text-[#183327]">
              Was {sale.previous_stage} · {new Date(sale.stage_changed_at).toLocaleDateString("en-IN")}
            </p>
          </div>
        )}

        {sale.stage === "CLOSED_WON" && (
          <div className="border-l border-green-500 bg-green-50 p-4 rounded mb-6">
            <p className="text-sm text-green-600 mb-1">Status</p>
            <p className="font-medium text-green-600">WON</p>
          </div>
        )}

        {sale.stage === "CLOSED_LOST" && (
          <div className="border-l border-red-500 bg-red-50 p-4 rounded mb-6">
            <p className="text-sm text-red-600 mb-1">Status</p>
            <p className="font-medium text-red-600">LOST</p>
          </div>
        )}
      </Container>
    </Section>
  );

  function updateSaleOutcome(outcome: "won" | "lost") {
    const updateData: Record<string, unknown> = {};
    if (outcome === "won") {
      updateData.stage = "CLOSED_WON" as string;
      if (stageReason.trim()) {
        updateData.notes = `Won: ${stageReason.trim()}`;
      }
    } else {
      updateData.stage = "CLOSED_LOST" as string;
      if (stageReason.trim()) {
        updateData.notes = `Lost: ${stageReason.trim()}`;
      }
    }

    fetch("/api/admin/sales/" + id, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updateData),
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not update sale.");
        setShowWonLostModal(false);
        await loadSale();
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not update sale.");
      });
  }
}
