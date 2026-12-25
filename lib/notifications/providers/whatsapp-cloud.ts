// Meta WhatsApp Business Cloud API adapter for Phase 4
// Server-only module — never import into client components

import type {
  ProviderAdapter,
  ProviderSendParams,
  ProviderSendResult,
  WebhookEvent,
} from "../types";
import type { NotificationTemplate } from "../types";
import { createHmac, timingSafeEqual } from "node:crypto";

// Base Meta Graph API endpoint
const GRAPH_API_VERSION = process.env.META_GRAPH_API_VERSION || "v21.0";
const GRAPH_BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

// Meta Webhook verification constants
export function verifyMetaWebhookSignature(
  body: string,
  signature: string
): boolean {
  if (!process.env.META_APP_SECRET) {
    // Fail closed: reject when the signing secret is not configured
    return false;
  }

  const expectedHex = createHmac("sha256", process.env.META_APP_SECRET)
    .update(body)
    .digest("hex");
  const expected = `sha256=${expectedHex}`;
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;
  try {
    return timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}

export async function send(params: ProviderSendParams): Promise<ProviderSendResult> {
  const { recipient, template, variables, idempotency_key } = params;

  // Validate required variables
  const requiredMissing = template.required_variables.filter(
    (v) => !variables[v]
  );
  if (requiredMissing.length > 0) {
    return {
      success: false,
      provider_message_id: null,
      error: `Missing required variables: ${requiredMissing.join(", ")}`,
      retryable: false,
    };
  }

  // Normalize recipient - strip wa: prefix if present
  const normalizedRecipient = recipient.replace(/^whatsapp:/i, "");

  // Build template payload
  const body = template.body.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] || match;
  });

  const payload = {
    messaging_product: "whatsapp",
    to: normalizedRecipient,
    type: "template",
    template: {
      name: template.provider_template_id || template.template_key,
      language: { code: template.language || "en" },
      components: [
        {
          type: "body",
          parameters: Object.values(variables).map((value) => ({ type: "text", text: String(value) })),
        },
      ],
    },
  };

  const response = await fetch(`${GRAPH_BASE_URL}/whatsapp/messages`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.META_WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      success: false,
      provider_message_id: null,
      error: data?.error?.message || "WhatsApp send failed",
      retryable: isRetryableError(response.status),
    };
  }

  return {
    success: true,
    provider_message_id: data?.messages?.[0] || null,
    error: null,
    retryable: false,
  };
}

export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  return verifyMetaWebhookSignature(payload, signature);
}

export function parseWebhookEvent(payload: unknown): WebhookEvent | null {
  try {
    const body = typeof payload === "string" ? JSON.parse(payload) : payload;

    // Meta webhook events include entry[0].changes[0].value
    if (!body?.entry || body.entry.length === 0) return null;

    const entry = body.entry[0];
    if (!entry.changes || entry.changes.length === 0) return null;

    const value = entry.changes[0].value;
    if (!value.messages && !value.statuses) return null;

    // Determine event type from status or messages
    let event_type: string;
    let status: string | null = null;
    let message_id: string | null = null;

    if (value.statuses && value.statuses.length > 0) {
      event_type = "message_status";
      status = mapMetaStatus(value.statuses[0].status);
      message_id = value.statuses[0].id || null;
    } else if (value.messages) {
      event_type = "incoming_message";
      event_type = "new_message";
      message_id = value.messages[0].id;
      status = "RECEIVED"; // incoming messages are received
    } else {
      return null;
    }

    return {
      provider: "META",
      event_id: value.wm_id || body?.entry?.[0].id || "",
      event_type,
      message_id,
      status: status as WebhookEvent["status"],
      timestamp: new Date().toISOString(),
      payload: body,
    };
  } catch (e) {
    console.error("Failed to parse WhatsApp webhook:", e);
    return null;
  }
}

function mapMetaStatus(status: string): string {
  const map: Record<string, string> = {
    "sent": "SENT",
    "delivered": "DELIVERED",
    "read": "READ",
    "failed": "FAILED",
  };
  return map[status] || "FAILED";
}

// Check if error is retryable
function isRetryableError(status: number): boolean {
  return status === 429 || status >= 500 || status === 400;
}

// Test endpoint helper
export async function verifyPhoneNumber(
  phoneNumberId?: string
): Promise<{ valid: boolean; error?: string }> {
  if (!process.env.META_WHATSAPP_PHONE_NUMBER_ID) {
    return { valid: false, error: "META_WHATSAPP_PHONE_NUMBER_ID not configured" };
  }

  try {
    const response = await fetch(
      `${GRAPH_BASE_URL}/${phoneNumberId}`,
      {
        headers: {
          "Authorization": `Bearer ${process.env.META_WHATSAPP_ACCESS_TOKEN}`,
        },
      }
    );

    if (!response.ok) {
      const err = await response.json();
      return { valid: false, error: err?.error?.message || "Phone number verification failed" };
    }

    return { valid: true };
  } catch (e) {
    return { valid: false, error: (e as Error).message };
  }
}

// Template management helpers
export async function checkTemplateStatus(
  templateName: string
): Promise<{ approved: boolean; status?: string; error?: string }> {
  if (!process.env.META_WHATSAPP_ACCESS_TOKEN) {
    return { approved: false, error: "META_WHATSAPP_ACCESS_TOKEN not configured" };
  }

  try {
    const response = await fetch(
      `${GRAPH_BASE_URL}/${templateName}`,
      {
        headers: {
          "Authorization": `Bearer ${process.env.META_WHATSAPP_ACCESS_TOKEN}`,
        },
      }
    );

    if (!response.ok) {
      const err = await response.json();
      return { approved: false, status: err?.error?.code, error: err?.error?.message };
    }

    const data = await response.json();
    // Check if template is approved
    const data_str = JSON.stringify(data).toLowerCase();
    const isApproved = data_str.includes("approved") || data_str.includes("status") || data_str.includes("verified");
    return { approved: isApproved, status: data?.status || undefined };
  } catch (e) {
    return { approved: false, error: (e as Error).message };
  }
}
