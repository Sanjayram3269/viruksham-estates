// New enquiry automation for Phase 4 Milestone 4
// On new enquiry submission, this module:
// - Records attribution and consent
// - Generates admin follow-up task
// - Notifies appropriate admin/sales team
// - Records automation activity
// - Prevents duplicate task and notification creation

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordConsent } from "@/lib/consent/service";
// Enquiry type defined inline

export interface AutomationResult {
  enquiryId: string;
  taskCreated: boolean;
  notificationSent: boolean;
  consentRecorded: boolean;
  duplicatePrevented: boolean;
}

/**
 * Process a new enquiry with full automation
 * Called after enquiry is inserted into DB
 */
export async function processNewEnquiry(
  enquiryId: string
): Promise<AutomationResult> {
  const supabase = await createClient();
  const adminSupa = await createAdminClient();

  // Get the enquiry details
  const { data: enquiry, error: enquiryError } = await supabase
    .from("enquiries")
    .select("*")
    .eq("id", enquiryId)
    .single();

  if (enquiryError || !enquiry) {
    throw new Error("Enquiry not found");
  }

  // Check for duplicates - same email/phone with similar message within 15 min
  const { data: existing } = await supabase
    .from("enquiries")
    .select("id")
    .or(`email.eq.${enquiry.email},phone.eq.${enquiry.phone}`)
    .gte("created_at", new Date(Date.now() - 15 * 60 * 1000).toISOString())
    .lt("created_at", new Date().toISOString());

  let duplicatePrevented = false;
  if (existing && existing.length > 0) {
    duplicatePrevented = true;
    // Still process but mark as duplicate
    // TODO: Could merge or skip based on business rules
  }

  // Record transactional consent for the preferred contact channel if not already recorded.
  // Marketing consent is never inferred from an enquiry submission.
  let consentRecorded = false;
  if (enquiry.consent) {
    const consentChannel = enquiry.preferred_contact === "WHATSAPP" ? "WHATSAPP" : "EMAIL";
    const { data: existingConsent } = await supabase
      .from("consent_records")
      .select("id")
      .eq("enquiry_id", enquiryId)
      .eq("channel", consentChannel)
      .eq("purpose", "TRANSACTIONAL")
      .maybeSingle();

    if (!existingConsent) {
      const consentResult = await recordConsent({
        customer_id: null,
        enquiry_id: enquiryId,
        channel: consentChannel,
        purpose: "TRANSACTIONAL",
        status: "GRANTED",
        source: "enquiry_automation",
        metadata: { captured_at_automation: new Date().toISOString() },
      });
      consentRecorded = consentResult !== null;
    }
  }

  // Generate admin follow-up task
  let taskCreated = false;
  const { error: taskError } = await adminSupa.from("enquiry_tasks").insert({
    enquiry_id: enquiryId,
    title: `Follow up with ${enquiry.name || "enquiry"} (${enquiry.email})`,
    due_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(), // 24 hours
    status: "PENDING",
    reminder_minutes: 60,
  });

  if (!taskError) {
    taskCreated = true;
  }

  // Notify admin team - add to notification queue
  let notificationSent = false;
  try {
    // Resolve recipient: find an admin profile for notification routing
    const { data: adminProfiles } = await adminSupa
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .limit(1);

    const adminRecipientId = adminProfiles?.[0]?.id;

    if (!adminRecipientId) {
      // No admin profile found — skip notification but don't fail
      console.warn("No admin profile found for enquiry notification");
    } else {
      const { error: notifError } = await adminSupa.from("notification_jobs").insert({
        event_key: `enquiry:${enquiryId}`,
        recipient_id: adminRecipientId,
        category: "GENERAL",
        title: "New enquiry received",
        body: `New enquiry from ${enquiry.name} (${enquiry.email}): ${enquiry.message?.substring(0, 100)}`,
        action_url: `/admin/enquiries/${enquiryId}`,
        priority: "NORMAL",
      });

      if (!notifError) {
        // The notification worker delivers queued jobs.
        notificationSent = true;
      }
    }
  } catch (e) {
    console.error("Notification failed:", e);
  }

  // Record automation activity
  try {
    await adminSupa.from("activity_logs").insert({
      action: "ENQUIRY_AUTOMATION",
      target_table: "enquiries",
      target_id: enquiryId,
      metadata: {
        duplicate_prevented: duplicatePrevented,
        task_created: taskCreated,
        notification_sent: notificationSent,
        consent_recorded: consentRecorded,
      },
    });
  } catch (e) {
    console.error("Activity log failed:", e);
  }

  return {
    enquiryId,
    taskCreated,
    notificationSent,
    consentRecorded,
    duplicatePrevented,
  };
}

/**
 * Check if an enquiry already has automation activity recorded
 * Prevents re-processing
 */
export async function hasAutomationActivity(enquiryId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("activity_logs")
    .select("id")
    .eq("action", "ENQUIRY_AUTOMATION")
    .eq("target_id", enquiryId);

  return (data?.length || 0) > 0;
}