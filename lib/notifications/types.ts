// Notification types for Phase 4 Communication & Automation Platform

export type NotificationChannel = "IN_APP" | "EMAIL" | "WHATSAPP";

export type NotificationStatus =
  | "QUEUED"
  | "PROCESSING"
  | "ACCEPTED"
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "FAILED"
  | "CANCELLED";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type NotificationCategory =
  | "ENQUIRY_ACKNOWLEDGEMENT"
  | "SITE_VISIT_CONFIRMATION"
  | "SITE_VISIT_REMINDER"
  | "SITE_VISIT_RESCHEDULED"
  | "FOLLOWUP_ASSIGNMENT"
  | "FOLLOWUP_REMINDER"
  | "FOLLOWUP_OVERDUE"
  | "SALES_WON"
  | "SALES_LOST"
  | "SYSTEM_HEALTH"
  | "DAILY_SUMMARY"
  | "WEEKLY_SUMMARY";

export type NotificationEvent =
  | "enquiry.created"
  | "enquiry.converted"
  | "site_visit.scheduled"
  | "site_visit.rescheduled"
  | "site_visit.cancelled"
  | "followup.assigned"
  | "followup.due_soon"
  | "followup.overdue"
  | "sales.closed_won"
  | "sales.closed_lost";

export interface NotificationJob {
  id: string;
  event_key: string;
  recipient_id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  action_url: string;
  priority: NotificationPriority;
  due_at: string;
  status: "PENDING" | "DELIVERED" | "FAILED" | "SKIPPED";
  attempts: number;
  last_error: string | null;
  created_at: string;
  delivered_at: string | null;
  // Phase 4 extensions (pending migration)
  channel: NotificationChannel;
  template_id: string | null;
  provider_message_id: string | null;
  delivery_status: NotificationStatus;
  idempotency_key: string | null;
  metadata: Record<string, unknown> | null;
}

export interface NotificationAttempt {
  id: string;
  job_id: string;
  attempt: number;
  status: string;
  error: string | null;
  executed_at: string;
}

export interface NotificationTemplate {
  id: string;
  template_key: string;
  channel: NotificationChannel;
  language: string;
  subject: string | null;
  body: string;
  required_variables: string[];
  is_active: boolean;
  provider_approved: boolean;
  provider_template_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRecipient {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string;
  role: string;
  notification_preferences?: {
    in_app: boolean;
    timezone: string;
  };
}

export interface NotificationEventPayload {
  event: NotificationEvent;
  entity_id: string;
  entity_type: string;
  actor_id?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface ProviderSendResult {
  success: boolean;
  provider_message_id: string | null;
  error: string | null;
  retryable: boolean;
}

export interface ProviderAdapter {
  send(params: ProviderSendParams): Promise<ProviderSendResult>;
  verifyWebhookSignature(payload: string, signature: string): boolean;
  parseWebhookEvent(payload: unknown): WebhookEvent | null;
}

export interface ProviderSendParams {
  recipient: string;
  template: NotificationTemplate;
  variables: Record<string, string>;
  idempotency_key?: string;
}

export interface WebhookEvent {
  provider: "META" | "RESEND";
  event_id: string;
  event_type: string;
  message_id: string | null;
  status: NotificationStatus | null;
  timestamp: string;
  payload: Record<string, unknown>;
}

export interface ConsentRecord {
  customer_id: string;
  channel: NotificationChannel;
  consent_type: "TRANSACTIONAL" | "MARKETING";
  granted: boolean;
  granted_at: string | null;
  revoked_at: string | null;
  source: string | null;
}
