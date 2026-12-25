// Resend email provider adapter for Phase 4
// Server-only module — never import into client components

import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  ProviderSendParams,
  ProviderSendResult,
  WebhookEvent,
} from "../types";

// Resend SDK or direct API
export async function send(params: ProviderSendParams): Promise<ProviderSendResult> {
  const { recipient, template, variables, idempotency_key } = params;

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return {
      success: false,
      provider_message_id: null,
      error: "Resend provider is not configured",
      retryable: false,
    };
  }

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

  // Build email payload
  const emailBody = renderTemplate(template.body, variables);
  const emailSubject = template.subject || `Notification — ${template.template_key}`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      ...(idempotency_key ? { "Idempotency-Key": idempotency_key } : {}),
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to: recipient,
      subject: emailSubject,
      html: emailBody,
      text: emailBody, // plain-text fallback
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      success: false,
      provider_message_id: null,
      error: data.error?.message || "Resend send failed",
      retryable: response.status === 429 || response.status >= 500,
    };
  }

  return {
    success: true,
    provider_message_id: data?.id || data?.sent?.id || null,
    error: null,
    retryable: false,
  };
}

export function verifyWebhookSignature(
  payload: string,
  signature: string
): boolean {
  if (!process.env.RESEND_WEBHOOK_SECRET) {
    // Fail closed: reject if secret not configured
    return false;
  }
  const hmac = createHmac("sha256", process.env.RESEND_WEBHOOK_SECRET);
  const digest = hmac.update(payload).digest("base64");
  const expectedBuf = Buffer.from(`sha256=${digest}`);
  const signatureBuf = Buffer.from(signature);
  if (expectedBuf.length !== signatureBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, signatureBuf);
}

export function parseWebhookEvent(payload: unknown): WebhookEvent | null {
  try {
    const body = typeof payload === "string" ? JSON.parse(payload) : payload;

    return {
      provider: "RESEND",
      event_id: body?.id || body?.event_id || "",
      event_type: body?.event || body?.type || "",
      message_id: body?.sent?.id || body?.id || null,
      status: mapResendStatus(body?.event || "") as WebhookEvent["status"],
      timestamp: new Date().toISOString(),
      payload: body,
    };
  } catch {
    return null;
  }
}

function mapResendStatus(event: string): string {
  const map: Record<string, string> = {
    "sent": "SENT",
    "delivered": "DELIVERED",
    "failed": "FAILED",
    "bounced": "FAILED",
    "complained": "FAILED",
  };
  return map[event] || "FAILED";
}

export function renderTemplate(
  body: string,
  variables: Record<string, string>
): string {
  return body.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] || match;
  });
}