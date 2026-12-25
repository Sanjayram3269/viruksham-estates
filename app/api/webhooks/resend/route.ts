// Resend webhook receiver for email events
// GET: health check
// POST: event receiver with signature verification and delivery tracking

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export async function GET() {
  return new NextResponse("Resend webhook is active", { status: 200 });
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const signature = request.headers.get("X-Resend-Signature");
  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");
  const body = await request.text();

  // Enforce fail-closed: reject if webhook secret not configured
  if (!process.env.RESEND_WEBHOOK_SECRET) {
    return new NextResponse("Webhook secret not configured", { status: 401 });
  }

  // Resend signs webhooks with Svix. Also accept the legacy X-Resend-Signature format.
  if (svixId && svixTimestamp && svixSignature) {
    const key = secret!.startsWith("whsec_")
      ? Buffer.from(secret!.slice("whsec_".length), "base64")
      : Buffer.from(secret!, "utf8");
    const expected = createHmac("sha256", key)
      .update(`${svixId}.${svixTimestamp}.${body}`)
      .digest("base64");
    const signatures = svixSignature.split(" ").map((part) => part.split(",")[1]).filter(Boolean);
    if (!signatures.some((sig) => safeEqual(sig, expected))) {
      console.error("Invalid Resend webhook signature");
      return new NextResponse("Invalid signature", { status: 401 });
    }
  } else {
    if (!signature) {
      return new NextResponse("Missing signature", { status: 401 });
    }

    const hmac = createHmac("sha256", secret!);
    const digest = hmac.update(body).digest("base64");
    const expected = "sha256=" + digest;

    if (!safeEqual(expected, signature)) {
      console.error("Invalid Resend webhook signature");
      return new NextResponse("Invalid signature", { status: 401 });
    }
  }

  try {
    const payload = JSON.parse(body);
    const eventType = payload?.event || payload?.type || "";
    const messageId = payload?.data?.email_id || payload?.sent?.id || payload?.email_id || payload?.id || null;

    // Replay protection: one row per provider event type + message id.
    const eventKey = payload?.event_id || payload?.data?.email_id || payload?.sent?.id || payload?.id || messageId;
    const eventId = eventKey && eventType ? `${eventType}:${eventKey}` : eventKey;
    if (eventId) {
      let supabase;
      try {
        supabase = createAdminClient();
      } catch {
        console.error("Admin client not configured for replay check");
        return new NextResponse("OK", { status: 200 });
      }

      const { error: insertError } = await supabase.from("webhook_events").insert({
        provider: "RESEND",
        event_id: String(eventId),
        event_type: eventType,
        payload_hash: createHash("sha256").update(body).digest("hex"),
      });

      if (insertError) {
        if (insertError.code === "23505") {
          // Duplicate event — already processed.
          return new NextResponse("OK", { status: 200 });
        }
        console.error("Could not record Resend webhook event:", insertError.message);
        return new NextResponse("Could not record event", { status: 500 });
      }
    }

    // Process delivery status updates
    if (messageId && eventType) {
      let supabase;
      try {
        supabase = createAdminClient();
      } catch {
        console.error("Admin client not configured for webhook processing");
        return new NextResponse("OK", { status: 200 });
      }

      const normalizedType = String(eventType).toLowerCase().replace(/^email\./, "");
      const statusMap: Record<string, string> = {
        "sent": "SENT",
        "delivered": "DELIVERED",
        "failed": "FAILED",
        "bounced": "FAILED",
        "complained": "FAILED",
      };
      const status = statusMap[normalizedType] || null;

      if (status) {
        const { data: job } = await supabase
          .from("notification_jobs")
          .select("id, provider_message_id")
          .eq("provider_message_id", messageId)
          .maybeSingle();

        if (job) {
          const updateData: Record<string, unknown> = {
            delivery_status: status,
          };

          if (status === "DELIVERED") {
            updateData.delivered_at = new Date().toISOString();
            updateData.status = "DELIVERED";
          } else if (status === "FAILED") {
            updateData.last_error = payload?.error?.message || "Resend event: " + eventType;
          }

          await supabase
            .from("notification_jobs")
            .update(updateData)
            .eq("id", job.id);

          await supabase.from("notification_attempts").insert({
            job_id: job.id,
            attempt: 0, // webhook update, not a retry
            status,
            error: status === "FAILED" ? (payload?.error?.message || eventType) : null,
            executed_at: new Date().toISOString(),
          });
        }
      }
    }

    return new NextResponse("OK", { status: 200 });
  } catch {
    console.error("Resend webhook parse error");
    return new NextResponse("Bad request", { status: 400 });
  }
}
