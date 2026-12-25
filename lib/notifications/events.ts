// Notification event definitions and emission for Phase 4

import type { NotificationEvent, NotificationEventPayload } from "./types";

export const NOTIFICATION_EVENTS: Record<NotificationEvent, { category: string; description: string }> = {
  "enquiry.created": { category: "ENQUIRY_ACKNOWLEDGEMENT", description: "New enquiry submitted" },
  "enquiry.converted": { category: "ENQUIRY_ACKNOWLEDGEMENT", description: "Enquiry converted to customer" },
  "site_visit.scheduled": { category: "SITE_VISIT_CONFIRMATION", description: "Site visit scheduled" },
  "site_visit.rescheduled": { category: "SITE_VISIT_RESCHEDULED", description: "Site visit rescheduled" },
  "site_visit.cancelled": { category: "SITE_VISIT_CONFIRMATION", description: "Site visit cancelled" },
  "followup.assigned": { category: "FOLLOWUP_ASSIGNMENT", description: "Follow-up assigned to employee" },
  "followup.due_soon": { category: "FOLLOWUP_REMINDER", description: "Follow-up approaching due date" },
  "followup.overdue": { category: "FOLLOWUP_OVERDUE", description: "Follow-up overdue" },
  "sales.closed_won": { category: "SALES_WON", description: "Sale closed as won" },
  "sales.closed_lost": { category: "SALES_LOST", description: "Sale closed as lost" },
};

export function createEventPayload(
  event: NotificationEvent,
  entityId: string,
  entityType: string,
  actorId?: string,
  metadata?: Record<string, unknown>
): NotificationEventPayload {
  return {
    event,
    entity_id: entityId,
    entity_type: entityType,
    actor_id: actorId,
    metadata,
    timestamp: new Date().toISOString(),
  };
}

export function getEventCategory(event: NotificationEvent): string {
  return NOTIFICATION_EVENTS[event]?.category || "SYSTEM_HEALTH";
}
