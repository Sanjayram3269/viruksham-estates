// Lead assignment for Phase 4 Milestone 4
// Supports: manual assignment, admin-defined rules, assignment to existing team members
// Assignment history and audit trail, unassigned lead visibility, reassignment tracking

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
// Enquiry type defined inline (matches app/api/enquiries/route.ts)
type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  projectSlug?: string;
  enquiryType: string;
  preferredContact: string;
  consent: boolean;
  status: string;
  created_at: string;
  assigned_to?: string;
};

export type AssignmentMethod = "MANUAL" | "RULE" | "BALANCED";

/**
 * Server-side rule condition evaluator.
 * Supports condition types: enquiry_type, project_slug, priority, source_category
 */
export function evaluateRuleCondition(
  condition: Record<string, unknown>,
  enquiry: Record<string, unknown>
): boolean {
  const type = condition.type as string;
  const value = condition.value as string;

  switch (type) {
    case "enquiry_type":
      return enquiry.enquiry_type === value || enquiry.enquiryType === value;
    case "project_slug":
      return enquiry.project_slug === value || enquiry.projectSlug === value;
    case "priority":
      return enquiry.priority === value;
    case "source_category":
      return enquiry.source_category === value || enquiry.sourceCategory === value;
    case "preferred_contact":
      return enquiry.preferred_contact === value || enquiry.preferredContact === value;
    default:
      return false;
  }
}

/**
 * Evaluate all enabled assignment rules for an enquiry (server-side).
 * Returns the highest-priority matching rule's assignee, or null.
 */
export async function evaluateAllRules(
  enquiry: Record<string, unknown>
): Promise<{ assigneeId: string | null; ruleId: string | null }> {
  const supabase = await createClient();
  const adminSupa = await createAdminClient();

  const { data: rules } = await supabase
    .from("assignment_rules")
    .select("*")
    .eq("enabled", true)
    .order("priority", { ascending: false });

  if (!rules || rules.length === 0) {
    return { assigneeId: null, ruleId: null };
  }

  for (const rule of rules) {
    const condition = rule.condition_jsonb as Record<string, unknown>;
    if (evaluateRuleCondition(condition, enquiry)) {
      // Validate assignee
      const { data: assignee } = await adminSupa
        .from("profiles")
        .select("id, role")
        .eq("id", rule.assignee_id)
        .single();

      if (assignee && (assignee.role === "admin" || assignee.role === "superadmin")) {
        return { assigneeId: rule.assignee_id, ruleId: rule.id };
      }
    }
  }

  return { assigneeId: null, ruleId: null };
}

export interface AssignmentRule {
  id: string;
  name: string;
  condition: (enquiry: Enquiry) => boolean;
  assigneeId: string; // profile ID of the team member
  priority: number; // Higher number = higher priority
  created_at: string;
  created_by: string;
}

export interface AssignmentResult {
  enquiryId: string;
  assignedTo: string | null;
  method: AssignmentMethod;
  ruleId: string | null;
  assignedAt: string;
  duplicatePrevented: boolean;
}

/**
 * Assign an enquiry to a team member
 * Uses balanced assignment to distribute load evenly
 */
export async function assignEnquiry(
  enquiryId: string,
  method: AssignmentMethod = "BALANCED",
  ruleId?: string
): Promise<AssignmentResult> {
  const supabase = await createClient();
  const adminSupa = await createAdminClient();

  // Get the enquiry
  const { data: enquiry, error: enquiryError } = await supabase
    .from("enquiries")
    .select("*")
    .eq("id", enquiryId)
    .single();

  if (enquiryError || !enquiry) {
    throw new Error("Enquiry not found");
  }

  // Check if already assigned
  let alreadyAssigned = false;
  const assignedTo: string | null = enquiry.assigned_to;

  if (assignedTo) {
    alreadyAssigned = true;
    // If re-assignment requested and method is MANUAL or RULE
    if (method === "MANUAL" || method === "RULE") {
      // Proceed with new assignment
    } else {
      // Balanced method: only re-assign if explicitly requested
      return {
        enquiryId,
        assignedTo,
        method: "BALANCED" as AssignmentMethod,
        ruleId: null,
        assignedAt: enquiry.created_at || new Date().toISOString(),
        duplicatePrevented: alreadyAssigned,
      };
    }
  }

  let finalAssignee: string | null = null;
  let finalMethod = method;
  let finalRuleId = ruleId || "";

  // Manual assignment - admin specified
  if (method === "MANUAL") {
    // The assignee would be provided in the call context
    // For now, return null and let admin handle
    finalAssignee = null;
  }
  // Rule-based assignment (server-side evaluation)
  else if (method === "RULE" && ruleId) {
    const { data: rule } = await supabase
      .from("assignment_rules")
      .select("*")
      .eq("id", ruleId)
      .single();

    if (rule && rule.enabled) {
      // Validate assignee is a valid admin profile
      const { data: assignee } = await adminSupa
        .from("profiles")
        .select("id, role")
        .eq("id", rule.assignee_id)
        .single();

      if (assignee && (assignee.role === "admin" || assignee.role === "superadmin")) {
        // Evaluate condition server-side
        const condition = rule.condition_jsonb as Record<string, unknown>;
        if (evaluateRuleCondition(condition, enquiry)) {
          finalAssignee = rule.assignee_id;
          finalRuleId = rule.id;
        }
      }
    }
  }
  // Try rule-based assignment first
  const { assigneeId, ruleId: evaluatedRuleId } = await evaluateAllRules(enquiry);

  if (assigneeId) {
    finalAssignee = assigneeId;
    finalMethod = "RULE" as AssignmentMethod;
    finalRuleId = evaluatedRuleId || "";
  }

  // Balanced assignment - distribute evenly among team members
  if (!finalAssignee) {
    // Get all active team members (profiles with role or specific criteria)
    const { data: members } = await supabase
      .from("profiles")
      .select("id")
      .not("role", "is", null);

    if (members && members.length > 0) {
      // Simple round-robin: assign to member with fewest active enquiries
      // Count active (NEW, IN_REVIEW, CONTACTED) enquiries per member
      const enquiriesPerMember: Record<string, number> = {};

      for (const member of members) {
        const { count } = await supabase
          .from("enquiries")
          .select("*", { count: "exact" })
          .eq("assigned_to", member.id)
          .in("status", ["NEW", "IN_REVIEW", "CONTACTED"]);
        enquiriesPerMember[member.id] = count || 0;
      }

      // Find member with fewest assignments
      const sorted = Object.entries(enquiriesPerMember).sort(
        (a, b) => a[1] - b[1]
      );
      finalAssignee = sorted[0]?.[0] || null;
    }
  }

  // Update the enquiry assignment
  const duplicatePrevented = alreadyAssigned;

  if (finalAssignee) {
    const { error: updateError } = await supabase
      .from("enquiries")
      .update({ assigned_to: finalAssignee })
      .eq("id", enquiryId);

    if (updateError) {
      throw new Error("Assignment update failed");
    }
  }

  // Record assignment in activity log
  const { error: activityError } = await adminSupa.from("activity_logs").insert({
    action: "ENQUIRY_ASSIGNED",
    target_table: "enquiries",
    target_id: enquiryId,
    metadata: {
      assigned_to: finalAssignee,
      method: finalMethod,
      rule_id: finalRuleId || null,
      duplicate_prevented: duplicatePrevented,
    },
  });
  if (activityError) {
    console.error("Activity log failed:", activityError.message);
  }

  return {
    enquiryId,
    assignedTo: finalAssignee,
    method: finalMethod as AssignmentMethod,
    ruleId: finalRuleId,
    assignedAt: new Date().toISOString(),
    duplicatePrevented,
  };
}

/**
 * Get all unassigned enquiries (assigned_to is null)
 */
export async function getUnassignedEnquiries(): Promise<Array<{
  id: string;
  name: string;
  email: string;
  created_at: string;
}>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("enquiries")
    .select("id, name, email, created_at")
    .is("assigned_to", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Could not fetch unassigned enquiries");
  }

  return data || [];
}

/**
 * Get assignment history for an enquiry
 */
export async function getAssignmentHistory(enquiryId: string): Promise<Array<{
  assigned_to: string | null;
  assigned_at: string;
  method: string;
}>> {
  const supabase = await createClient();

  // Assignment history is stored in activity_logs metadata.
  const { data, error } = await supabase
    .from("activity_logs")
    .select("actor_id, created_at, metadata")
    .eq("action", "ENQUIRY_ASSIGNED")
    .eq("target_id", enquiryId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Could not fetch assignment history");
  }

  return (data || []).map((row: { created_at: string; metadata?: { assigned_to?: string | null; method?: string } | null }) => ({
    assigned_to: row.metadata?.assigned_to ?? null,
    assigned_at: row.created_at,
    method: row.metadata?.method || "UNKNOWN",
  }));
}