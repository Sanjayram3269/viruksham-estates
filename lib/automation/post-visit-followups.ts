// Post-visit follow-ups for Phase 4 Milestone 4
// After a completed site visit:
// - Create a follow-up task
// - Record the visit outcome
// - Allow admin to record customer interest and next steps
// - Schedule the next follow-up
// - Track completion and overdue status

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
// SiteVisit type defined inline

export type VisitOutcome = "INTERESTED" | "NOT_INTERESTED" | "NEEDS_FOLLOW_UP" | "CONVERTED" | "NO_SHOW";

export interface VisitFollowupResult {
  visitId: string;
  followupTaskId: string | null;
  outcomeRecorded: boolean;
  nextFollowupScheduled: boolean;
  completed: boolean;
}

/**
 * Create a follow-up task after a completed site visit
 */
export async function createPostVisitFollowup(
  visitId: string,
  outcome: {
    outcome: VisitOutcome;
    interestLevel?: "HIGH" | "MEDIUM" | "LOW";
    nextSteps?: string;
    followupDueDays?: number;
  }
): Promise<VisitFollowupResult> {
  const supabase = await createClient();
  const adminSupa = await createAdminClient();

  // Get the site visit details
  const { data: visit, error: visitError } = await supabase
    .from("site_visits")
    .select("*, customers(full_name, phone, email)")
    .eq("id", visitId)
    .single();

  if (visitError || !visit) {
    throw new Error("Site visit not found");
  }
  const customerInfo = visit.customers as { full_name?: string } | null;

  // Check for existing follow-up to prevent duplicates
  const { data: existingFollowup } = await supabase
    .from("followups")
    .select("id")
    .eq("customer_id", visit.customer_id)
    .ilike("title", `%${visitId}%`)
    .maybeSingle();

  if (existingFollowup) {
    return {
      visitId,
      followupTaskId: existingFollowup.id,
      outcomeRecorded: false,
      nextFollowupScheduled: false,
      completed: false,
    };
  }

  // Create the follow-up task
  const followupDueDays = outcome.followupDueDays || 7;
  const dueDate = new Date(Date.now() + followupDueDays * 24 * 3600 * 1000).toISOString();

  const { data: followup, error: followupError } = await adminSupa.from("followups").insert({
    customer_id: visit.customer_id,
    assigned_to: visit.assigned_to,
    title: `Post-visit follow-up: ${customerInfo?.full_name || "Customer"} (${outcome.outcome}) [${visitId}]`,
    due_date: dueDate,
    status: "PENDING",
    notes: outcome.nextSteps || `Visit outcome: ${outcome.outcome}, Interest: ${outcome.interestLevel || "N/A"}`,
  }).select();

  let followupTaskId: string | null = null;
  if (!followupError && followup && followup.length > 0) {
    followupTaskId = followup[0].id;
  }

  // Record the visit outcome (one outcome per visit)
  let outcomeRecorded = false;
  const { data: existingOutcome } = await supabase
    .from("site_visit_outcomes")
    .select("id")
    .eq("visit_id", visitId)
    .maybeSingle();

  if (!existingOutcome) {
    const { error: outcomeError } = await adminSupa.from("site_visit_outcomes").insert({
      visit_id: visitId,
      outcome: outcome.outcome,
      interest_level: outcome.interestLevel,
      next_steps: outcome.nextSteps,
      recorded_by: visit.assigned_to,
    });
    if (outcomeError) {
      console.error("Could not record visit outcome:", outcomeError.message);
    } else {
      outcomeRecorded = true;
    }
  }

  // Update the site visit with outcome
  const { error: visitUpdateError } = await adminSupa.from("site_visits")
    .update({
      status: "COMPLETED",
      feedback: JSON.stringify({
        outcome: outcome.outcome,
        interestLevel: outcome.interestLevel,
        nextSteps: outcome.nextSteps,
        followupDueDays,
      }),
    })
    .eq("id", visitId);
  if (visitUpdateError) {
    console.error("Could not update site visit:", visitUpdateError.message);
  }

  // Record automation activity
  const { error: activityError } = await adminSupa.from("activity_logs").insert({
    action: "POST_VISIT_FOLLOWUP",
    target_table: "site_visits",
    target_id: visitId,
    metadata: {
      outcome: outcome.outcome,
      interest_level: outcome.interestLevel ?? null,
      followup_task_id: followupTaskId,
    },
  });
  if (activityError) {
    console.error("Activity log failed:", activityError.message);
  }

  return {
    visitId,
    followupTaskId,
    outcomeRecorded,
    nextFollowupScheduled: !!followupTaskId,
    completed: true,
  };
}

/**
 * Get post-visit follow-ups that are due/overdue
 */
export async function getPostVisitFollowupsDue(): Promise<Array<{
  visitId: string;
  followupId: string;
  customerId: string;
  customerName: string;
  dueDate: string;
  isOverdue: boolean;
  outcome: VisitOutcome | null;
}>> {
  const supabase = await createClient();

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("followups")
    .select("*, customers(full_name)")
    .lte("due_date", now)
    .eq("status", "PENDING")
    .ilike("title", "%Post-visit%");

  if (error) {
    throw new Error("Could not fetch post-visit follow-ups");
  }

  return (data || []).map((followup: {
    id: string;
    customer_id: string;
    due_date: string;
    title?: string;
    customers?: { full_name?: string } | null;
  }) => ({
    visitId: followup.title?.match(/\[([0-9a-f-]{36})\]/i)?.[1] || "",
    followupId: followup.id,
    customerId: followup.customer_id,
    customerName: followup.customers?.full_name || "Unknown",
    dueDate: followup.due_date,
    isOverdue: new Date(followup.due_date) < new Date(),
    outcome: null,
  }));
}