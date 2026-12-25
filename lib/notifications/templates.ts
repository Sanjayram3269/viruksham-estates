// Notification template definitions and rendering for Phase 4

import type { NotificationTemplate } from "./types";

export const DEFAULT_TEMPLATES: Omit<NotificationTemplate, "id" | "created_at" | "updated_at">[] = [
  {
    template_key: "enquiry_acknowledgement",
    channel: "EMAIL",
    language: "en",
    subject: "We received your enquiry — Viruksham Estates",
    body: "Dear {{name}},\n\nThank you for your enquiry. We have received your message and our team will get back to you shortly.\n\nYour enquiry reference: {{enquiry_id}}\n\nBest regards,\nViruksham Estates Team",
    required_variables: ["name", "enquiry_id"],
    is_active: true,
    provider_approved: false,
    provider_template_id: null,
  },
  {
    template_key: "site_visit_confirmation",
    channel: "EMAIL",
    language: "en",
    subject: "Site Visit Confirmation — Viruksham Estates",
    body: "Dear {{name}},\n\nYour site visit has been scheduled.\n\nProject: {{project_name}}\nDate: {{visit_date}}\nTime: {{visit_time}}\nLocation: {{location}}\n\nPlease arrive 10 minutes early. If you need to reschedule, contact us.\n\nBest regards,\nViruksham Estates Team",
    required_variables: ["name", "project_name", "visit_date", "visit_time", "location"],
    is_active: true,
    provider_approved: false,
    provider_template_id: null,
  },
  {
    template_key: "site_visit_reminder",
    channel: "EMAIL",
    language: "en",
    subject: "Reminder: Site Visit Tomorrow — Viruksham Estates",
    body: "Dear {{name}},\n\nThis is a reminder for your site visit tomorrow.\n\nProject: {{project_name}}\nDate: {{visit_date}}\nTime: {{visit_time}}\nLocation: {{location}}\n\nSee you there!\n\nViruksham Estates Team",
    required_variables: ["name", "project_name", "visit_date", "visit_time", "location"],
    is_active: true,
    provider_approved: false,
    provider_template_id: null,
  },
  {
    template_key: "followup_assignment",
    channel: "EMAIL",
    language: "en",
    subject: "Follow-up Assigned — Viruksham Estates CRM",
    body: "You have been assigned a follow-up.\n\nTitle: {{title}}\nDue Date: {{due_date}}\nCustomer: {{customer_name}}\n\nView in CRM: {{crm_link}}",
    required_variables: ["title", "due_date", "customer_name", "crm_link"],
    is_active: true,
    provider_approved: false,
    provider_template_id: null,
  },
  {
    template_key: "followup_reminder",
    channel: "EMAIL",
    language: "en",
    subject: "Reminder: Follow-up Due — Viruksham Estates CRM",
    body: "Your follow-up is due.\n\nTitle: {{title}}\nDue Date: {{due_date}}\nStatus: {{status}}\n\nView in CRM: {{crm_link}}",
    required_variables: ["title", "due_date", "status", "crm_link"],
    is_active: true,
    provider_approved: false,
    provider_template_id: null,
  },
];

export function renderTemplate(
  body: string,
  variables: Record<string, string>
): string {
  return body.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] ?? match;
  });
}

export function validateVariables(
  required: string[],
  provided: Record<string, string>
): { valid: boolean; missing: string[] } {
  const missing = required.filter((key) => !provided[key]);
  return { valid: missing.length === 0, missing };
}

export function getTemplateByKey(
  templates: NotificationTemplate[],
  key: string
): NotificationTemplate | null {
  return templates.find((t) => t.template_key === key && t.is_active) || null;
}
