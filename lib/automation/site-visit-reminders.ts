// Site-visit reminders for Phase 4 Milestone 4
// Supports: configurable reminder intervals, scheduled reminder jobs,
// rescheduling, cancellation, duplicate prevention, reminder delivery status

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
// SiteVisit type defined inline

export type ReminderStatus = "SCHEDULED" | "SENT" | "CANCELLED" | "OBSOLETE";

export interface ReminderConfig {
  id: string;
  visitId: string;
  reminderIntervalMinutes: number;
  nextReminderAt: string;
  status: ReminderStatus;
  sentCount: number;
  lastSentAt: string | null;
  cancellationReason: string | null;
}

/**
 * Create a reminder for a site visit
 * Called when a site visit is scheduled
 */
export async function createSiteVisitReminder(
  visitId: string,
  config: {
    reminderIntervalMinutes: number;
  }
): Promise<ReminderConfig> {
  const supabase = await createClient();
  const adminSupa = await createAdminClient();

  // Check for existing reminders to prevent duplicates
  const { data: existing } = await supabase
    .from("site_visit_reminders")
    .select("*")
    .eq("visit_id", visitId)
    .eq("status", "SCHEDULED");

  if (existing && existing.length > 0) {
    // Return existing reminder instead of creating duplicate
    return {
      id: existing[0].id,
      visitId,
      reminderIntervalMinutes: existing[0].reminder_interval_minutes,
      nextReminderAt: existing[0].next_reminder_at,
      status: existing[0].status as ReminderStatus,
      sentCount: existing[0].sent_count,
      lastSentAt: existing[0].last_sent_at,
      cancellationReason: existing[0].cancellation_reason,
    };
  }

  // Get the site visit details
  const { data: visit } = await supabase
    .from("site_visits")
    .select("*")
    .eq("id", visitId)
    .single();

  if (!visit) {
    throw new Error("Site visit not found");
  }

  // Calculate next reminder time
  const scheduledAt = new Date(visit.scheduled_at);
  const nextReminderAt = new Date(
    scheduledAt.getTime() - config.reminderIntervalMinutes * 60 * 1000
  ).toISOString();

  // Create the reminder
  const { data, error } = await adminSupa.from("site_visit_reminders").insert({
    visit_id: visitId,
    reminder_interval_minutes: config.reminderIntervalMinutes,
    next_reminder_at: nextReminderAt,
    status: "SCHEDULED",
    sent_count: 0,
    last_sent_at: null,
    cancellation_reason: null,
  }).select();

  if (error) {
    throw new Error("Reminder creation failed");
  }

  return {
    id: data[0].id,
    visitId,
    reminderIntervalMinutes: data[0].reminder_interval_minutes,
    nextReminderAt: data[0].next_reminder_at,
    status: data[0].status as ReminderStatus,
    sentCount: data[0].sent_count,
    lastSentAt: data[0].last_sent_at,
    cancellationReason: data[0].cancellation_reason,
  };
}

/**
 * Get all scheduled reminders due now
 */
export async function getDueReminders(): Promise<ReminderConfig[]> {
  const supabase = await createClient();

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("site_visit_reminders")
    .select("*")
    .lte("next_reminder_at", now)
    .eq("status", "SCHEDULED");

  if (error) {
    throw new Error("Could not fetch due reminders");
  }

  return data || [];
}

/**
 * Mark a reminder as sent
 */
export async function markReminderSent(
  reminderId: string
): Promise<ReminderConfig> {
  const adminSupa = await createAdminClient();

  // Atomic increment via RPC (required — no client-side fallback)
  const { data: rpcData, error: rpcErr } = await adminSupa.rpc("increment_sent_count", {
    p_reminder_id: reminderId,
  });

  if (rpcErr) {
    throw new Error(`Could not mark reminder as sent: RPC failed — ${rpcErr.message}. The increment_sent_count RPC must be available in the database.`);
  }

  const rpcSentCount = typeof rpcData === "number" ? rpcData : 1;

  // Update status to SENT
  const { data, error } = await adminSupa.from("site_visit_reminders")
    .update({
      status: "SENT",
      last_sent_at: new Date().toISOString(),
    })
    .eq("id", reminderId)
    .select()
    .single();

  if (error) {
    throw new Error(`Could not mark reminder as sent: ${error.message}`);
  }

  return {
    id: data.id,
    visitId: data.visit_id,
    reminderIntervalMinutes: data.reminder_interval_minutes,
    nextReminderAt: data.next_reminder_at,
    status: data.status as ReminderStatus,
    sentCount: rpcSentCount,
    lastSentAt: data.last_sent_at,
    cancellationReason: data.cancellation_reason,
  };
} /**
 * Cancel a scheduled reminder
 */
export async function cancelReminder(
  reminderId: string,
  reason: string
): Promise<ReminderConfig> {
  const adminSupa = await createAdminClient();

  const { data, error } = await adminSupa.from("site_visit_reminders")
    .update({
      status: "CANCELLED",
      cancellation_reason: reason,
    })
    .eq("id", reminderId)
    .select();

  if (error) {
    throw new Error("Could not cancel reminder");
  }

  return {
    id: data[0].id,
    visitId: data[0].visit_id,
    reminderIntervalMinutes: data[0].reminder_interval_minutes,
    nextReminderAt: data[0].next_reminder_at,
    status: "CANCELLED" as ReminderStatus,
    sentCount: data[0].sent_count,
    lastSentAt: data[0].last_sent_at,
    cancellationReason: reason,
  };
}

/**
 * Handle rescheduling - cancel old reminder, create new one
 */
export async function rescheduleReminder(
  reminderId: string,
  newIntervalMinutes: number
): Promise<{ old: ReminderConfig; new: ReminderConfig }> {
  const adminSupa = await createAdminClient();

  // First get the old reminder details
  const { data: oldData } = await adminSupa.from("site_visit_reminders")
    .select("*")
    .eq("id", reminderId)
    .single();

  // Cancel the old reminder
  await adminSupa.from("site_visit_reminders")
    .update({ status: "OBSOLETE" })
    .eq("id", reminderId);

  // Create new reminder based on the same visit
  const visitId = oldData.visit_id;
  const newReminder = await createSiteVisitReminder(visitId, {
    reminderIntervalMinutes: newIntervalMinutes,
  });

  return {
    old: {
      id: oldData.id,
      visitId: oldData.visit_id,
      reminderIntervalMinutes: oldData.reminder_interval_minutes,
      nextReminderAt: oldData.next_reminder_at,
      status: "OBSOLETE" as ReminderStatus,
      sentCount: oldData.sent_count,
      lastSentAt: oldData.last_sent_at,
      cancellationReason: oldData.cancellation_reason,
    },
    new: newReminder,
  };
}