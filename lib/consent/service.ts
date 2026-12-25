// Shared server-side consent service for Phase 4 Milestone 1
// Used by API routes, workers, and provider adapters

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type ConsentChannel = "EMAIL" | "WHATSAPP";
export type ConsentPurpose = "TRANSACTIONAL" | "MARKETING";
export type ConsentStatus = "GRANTED" | "DECLINED" | "WITHDRAWN";

export interface ConsentRecord {
  id: string;
  customer_id: string | null;
  enquiry_id: string | null;
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  status: ConsentStatus;
  granted_at: string;
  withdrawn_at: string | null;
  source: string;
  wording_version: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface ConsentInput {
  customer_id?: string | null;
  enquiry_id?: string | null;
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  status: ConsentStatus;
  source: string;
  wording_version?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Record a consent event. Uses INSERT so each capture is a new row.
 * For withdrawal, creates a new row with status WITHDRAWN.
 */
export async function recordConsent(input: ConsentInput): Promise<ConsentRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("consent_records")
    .insert({
      customer_id: input.customer_id || null,
      enquiry_id: input.enquiry_id || null,
      channel: input.channel,
      purpose: input.purpose,
      status: input.status,
      granted_at: new Date().toISOString(),
      withdrawn_at: input.status === "WITHDRAWN" ? new Date().toISOString() : null,
      source: input.source,
      wording_version: input.wording_version || "v1.0",
      metadata: input.metadata || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Consent record insert failed:", error);
    return null;
  }
  return data as ConsentRecord;
}

/**
 * Withdraw consent through the controlled server-side function.
 * Updates the active GRANTED record to WITHDRAWN and writes an audit log.
 */
export async function withdrawConsent(
  customerId: string,
  channel: ConsentChannel,
  purpose: ConsentPurpose,
  _source: string
): Promise<ConsentRecord | null> {
  const supabase = await createClient();
  const { data: active } = await supabase
    .from("consent_records")
    .select("id")
    .eq("customer_id", customerId)
    .eq("channel", channel)
    .eq("purpose", purpose)
    .eq("status", "GRANTED")
    .maybeSingle();

  if (!active?.id) return null;

  const { data: result, error } = await supabase.rpc("withdraw_consent", {
    p_consent_id: active.id,
  });
  if (error) {
    console.error("withdraw_consent RPC failed:", error.message);
    return null;
  }
  if ((result as { success?: boolean } | null)?.success !== true) return null;

  const { data: updated } = await supabase
    .from("consent_records")
    .select("*")
    .eq("id", active.id)
    .single();
  return (updated as ConsentRecord) ?? null;
}

/**
 * Check if a customer has valid (GRANTED and not WITHDRAWN) marketing consent.
 */
export async function hasMarketingConsent(
  customerId: string,
  channel: ConsentChannel
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("has_marketing_consent", {
    p_customer_id: customerId,
    p_channel: channel,
  });
  if (error) {
    console.error("has_marketing_consent check failed:", error);
    return false; // Fail closed
  }
  return data === true;
}

/**
 * Check if a customer has valid transactional consent for a channel.
 */
export async function hasTransactionalConsent(
  customerId: string,
  channel: ConsentChannel
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("has_transactional_consent", {
    p_customer_id: customerId,
    p_channel: channel,
  });
  if (error) {
    console.error("has_transactional_consent check failed:", error);
    return false;
  }
  return data === true;
}

/**
 * Get all consent records for a customer (for admin visibility).
 */
export async function getConsentRecords(
  customerId?: string,
  enquiryId?: string
): Promise<ConsentRecord[]> {
  const supabase = await createClient();
  let query = supabase.from("consent_records").select("*").order("granted_at", { ascending: false });

  if (customerId) query = query.eq("customer_id", customerId);
  if (enquiryId) query = query.eq("enquiry_id", enquiryId);

  const { data, error } = await query;
  if (error) {
    console.error("Consent records fetch failed:", error);
    return [];
  }
  return (data || []) as ConsentRecord[];
}

/**
 * Admin update: withdraw consent on behalf of customer.
 */
export async function adminWithdrawConsent(
  customerId: string,
  channel: ConsentChannel,
  purpose: ConsentPurpose,
  _adminId: string
): Promise<ConsentRecord | null> {
  return withdrawConsent(customerId, channel, purpose, "admin_override");
}

/**
 * Check if marketing email is allowed for a customer.
 */
export async function canSendMarketingEmail(customerId: string): Promise<{ allowed: boolean; reason: string }> {
  const hasConsent = await hasMarketingConsent(customerId, "EMAIL");
  if (!hasConsent) {
    return { allowed: false, reason: "No valid email marketing consent" };
  }
  return { allowed: true, reason: "Email marketing consent valid" };
}

/**
 * Check if marketing WhatsApp is allowed for a customer.
 */
export async function canSendMarketingWhatsApp(customerId: string): Promise<{ allowed: boolean; reason: string }> {
  const hasConsent = await hasMarketingConsent(customerId, "WHATSAPP");
  if (!hasConsent) {
    return { allowed: false, reason: "No valid WhatsApp marketing consent" };
  }
  return { allowed: true, reason: "WhatsApp marketing consent valid" };
}
