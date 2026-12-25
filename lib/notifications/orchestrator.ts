// Notification orchestrator for Phase 4
// Core logic for event processing, recipient resolution, and job creation

import type {
  NotificationEvent,
  NotificationEventPayload,
  NotificationJob,
  NotificationCategory,
  NotificationChannel,
  NotificationPriority,
} from "./types";
import type { UserChannelPreferences, ChannelPreferences } from "./preferences";
import type { ConsentRecord } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createEventPayload, getEventCategory } from "./events";
import { hasConsent, isConsentExpired, defaultChannelPreferences, defaultUserPreferences } from "./preferences";
import { validateIdempotencyKey, generateIdempotencyKey, isDuplicateError } from "./idempotency";

/**
 * Resolve which channels to use for notification based on preferences and consent
 */
export function resolveChannels(
  category: NotificationCategory,
  userPreferences: UserChannelPreferences,
  channelPreferences: ChannelPreferences,
  consent: ConsentRecord | null
): { channels: NotificationChannel[]; reason: string } {
  const available: NotificationChannel[] = [];

  // Always check in-app first
  if (userPreferences.in_app) {
    available.push("IN_APP");
  }

  // Check email
  if (
    channelPreferences.email_enabled &&
    !isConsentExpired(consent) &&
    hasConsent(consent, "EMAIL", "TRANSACTIONAL")
  ) {
    available.push("EMAIL");
  }

  // Check WhatsApp
  if (
    channelPreferences.whatsapp_enabled &&
    !isConsentExpired(consent) &&
    hasConsent(consent, "WHATSAPP", "TRANSACTIONAL")
  ) {
    available.push("WHATSAPP");
  }

  if (available.length === 0) {
    return { channels: [], reason: "No consent or preferences allow sending" };
  }

  return { channels: available, reason: "Channels resolved successfully" };
}

/**
 * Validate a notification event and generate a job payload
 */
export function prepareJobPayload(
  event: NotificationEvent,
  entityId: string,
  entityType: string,
  actorId?: string,
  recipient?: string,
  metadata?: Record<string, unknown>,
  jobPriority: NotificationPriority = "NORMAL"
): {
  event_key: string;
  title: string;
  body: string;
  action_url: string;
  due_at: string;
  channel: NotificationChannel;
  idempotency_key: string;
} {
  const payload = createEventPayload(event, entityId, entityType, actorId, metadata);
  const channel = recipient?.startsWith("whatsapp:") ? "WHATSAPP" : "EMAIL";
  const idempotencyKey = generateIdempotencyKey(
    event,
    entityId,
    recipient || "unknown",
    channel
  );

  return {
    event_key: `${entityType}:${entityId}:${event}`,
    title: `${event.replaceAll("_", " ").toUpperCase()}`,
    body: payload.event.replaceAll("_", " ").toUpperCase(),
    action_url: `/admin${recipient ? `/${entityType}/${recipient}` : ""}`,
    due_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    channel,
    idempotency_key: idempotencyKey,
  };
}

/**
 * Check if sending to a recipient should be skipped (idempotency check)
 * Returns true if the job already exists and was successfully delivered
 */
export async function shouldSkipJob(
  supabase: SupabaseClient,
  event_key: string,
  recipientId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("notification_jobs")
    .select("id, status, provider_message_id, delivery_status, attempts")
    .eq("event_key", event_key)
    .eq("recipient_id", recipientId)
    .maybeSingle();

  if (!data) return false;

  // Skip if already delivered successfully
  if (data.delivery_status === "DELIVERED" || data.delivery_status === "READ") {
    return true;
  }

  // Skip if only failed attempts exist and we've hit max attempts
  if (data.status === "FAILED" && (data.attempts || 0) >= 3) {
    return true;
  }

  return false;
}
