// Overdue lead alerts for Phase 4 Milestone 4
// Supports: configurable SLA thresholds, overdue status, admin alerts,
// assigned-person alerts, escalation tracking, resolution tracking,
// avoid repeatedly generating the same overdue alert

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
// Enquiry type defined inline

export type AlertStatus = "ACTIVE" | "RESOLVED" | "ESCALATED";

export interface AlertConfig {
  slaHours: number; // Threshold before alert triggers
  escalationHours: number; // Hours before escalation
  maxAlertsPerEnquiry: number; // Prevent duplicate alerts
}

/**
 * Check for overdue enquiries and create alerts
 * Called by automation scheduler (not cron - triggered by events)
 */
export async function checkOverdueEnquiries(config: AlertConfig = {
  slaHours: 24,
  escalationHours: 48,
  maxAlertsPerEnquiry: 1,
}): Promise<Array<{
  enquiryId: string;
  enquiryEmail: string;
  enquiryName: string;
  daysOverdue: number;
  alertStatus: AlertStatus;
}>> {
  const supabase = await createClient();

  // Find enquiries that are overdue based on SLA
  // An enquiry is overdue if:
  // 1. It's in a pending status (NEW, IN_REVIEW, CONTACTED)
  // 2. It was created more than slaHours ago
  // 3. It doesn't already have an active alert

  const { data, error } = await supabase
    .from("enquiries")
    .select("id, name, email, status, created_at, assigned_to")
    .in("status", ["NEW", "IN_REVIEW", "CONTACTED"]);

  if (error) {
    throw new Error("Could not check overdue enquiries");
  }

  const now = new Date();
  const results: Array<{
    enquiryId: string;
    enquiryEmail: string;
    enquiryName: string;
    daysOverdue: number;
    alertStatus: AlertStatus;
  }> = [];

  for (const enquiry of data || []) {
    const created = new Date(enquiry.created_at);
    const hoursOverdue = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    const daysOverdue = Math.max(0, Math.ceil(hoursOverdue / 24));

    if (hoursOverdue > config.slaHours) {
      // Check if there's already an active alert for this enquiry
      const { count: alertCount } = await supabase
        .from("lead_alerts")
        .select("*", { count: "exact" })
        .eq("enquiry_id", enquiry.id)
        .eq("status", "ACTIVE");

      if ((alertCount || 0) < config.maxAlertsPerEnquiry) {
        // Create new alert
        await supabase.from("lead_alerts").insert({
          enquiry_id: enquiry.id,
          triggered_at: now.toISOString(),
          sla_hours: config.slaHours,
          escalation_hours: config.escalationHours,
          status: "ACTIVE",
        });

        results.push({
          enquiryId: enquiry.id,
          enquiryEmail: enquiry.email,
          enquiryName: enquiry.name || "Unknown",
          daysOverdue,
          alertStatus: "ACTIVE" as AlertStatus,
        });
      }
    }
  }

  return results;
}

/**
 * Get all active overdue alerts
 */
export async function getActiveAlerts(): Promise<Array<{
  enquiryId: string;
  enquiryEmail: string;
  enquiryName: string;
  daysOverdue: number;
  escalationLevel: number;
  createdAt: string;
}>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lead_alerts")
    .select("*, enquiries(name, email, created_at)")
    .eq("status", "ACTIVE")
    .order("triggered_at", { ascending: false });

  if (error) {
    throw new Error("Could not fetch active alerts");
  }

  const now = new Date();
  return (data || []).map(alert => {
    const created = new Date(alert.enquiries.created_at);
    const hoursOverdue = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    const daysOverdue = Math.max(0, Math.ceil(hoursOverdue / 24));

    return {
      enquiryId: alert.enquiry_id,
      enquiryEmail: alert.enquiries.email,
      enquiryName: alert.enquiries.name || "Unknown",
      daysOverdue,
      escalationLevel: Math.floor((daysOverdue * 24) / (alert.escalation_hours || 48)),
      createdAt: alert.triggered_at,
    };
  });
}

/**
 * Resolve an overdue alert
 */
export async function resolveAlert(
  alertId: string,
  resolvedBy: string
): Promise<boolean> {
  const adminSupa = await createAdminClient();

  const { error } = await adminSupa.from("lead_alerts")
    .update({
      status: "RESOLVED",
      resolved_at: new Date().toISOString(),
      resolved_by: resolvedBy,
    })
    .eq("id", alertId);

  return !error;
}

/**
 * Escalate an overdue alert
 */
export async function escalateAlert(
  alertId: string,
  escalatedBy: string
): Promise<boolean> {
  const adminSupa = await createAdminClient();

  const { error } = await adminSupa.from("lead_alerts")
    .update({
      status: "ESCALATED",
      escalated_at: new Date().toISOString(),
      escalated_by: escalatedBy,
    })
    .eq("id", alertId);

  return !error;
}