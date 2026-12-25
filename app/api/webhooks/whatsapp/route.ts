// WhatsApp webhook receiver for Meta Cloud API
// GET: verification challenge
// POST: event receiver with signature verification and delivery tracking

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");
  const verifyToken = process.env.META_WHATSAPP_VERIFY_TOKEN;

  if (verifyToken && mode === "subscribe" && token === verifyToken) {
    return new NextResponse(challenge || "", { status: 200 });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("X-Hub-Signature-256");
  const body = await request.text();

  if (!signature || !process.env.META_APP_SECRET) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const parts = signature.split("=");
  const providedHex = parts.length === 2 && parts[0] === "sha256" ? parts[1] : "";
  const expectedHex = createHmac("sha256", process.env.META_APP_SECRET).update(body).digest("hex");

  if (!safeEqualHex(providedHex, expectedHex)) {
    console.error("Invalid WhatsApp webhook signature");
    return new NextResponse("Invalid signature", { status: 401 });
  }

  try {
    const payload = JSON.parse(body);

    let supabase;
    try {
      supabase = createAdminClient();
    } catch {
      console.error("Admin client not configured for webhook processing");
      return new NextResponse("OK", { status: 200 });
    }

    const entries = payload?.entry || [];

    for (const entry of entries) {
      const changes = entry?.changes || [];
      for (const change of changes) {
        const value = change?.value || {};
        if (!value.statuses || !Array.isArray(value.statuses)) continue;

        for (const statusUpdate of value.statuses) {
          const messageId = statusUpdate?.id;
          const metaStatus = statusUpdate?.status;
          const eventTimestamp = statusUpdate?.timestamp || "";
          if (!messageId || !metaStatus) continue;

          // Replay protection: unique per message + status transition.
          const eventId = `${entry?.id || "wa"}:${messageId}:${metaStatus}:${eventTimestamp}`;
          const { error: insertError } = await supabase.from("webhook_events").insert({
            provider: "META_WHATSAPP",
            event_id: eventId,
            event_type: "status_update",
            payload_hash: createHash("sha256").update(body).digest("hex"),
          });

          if (insertError) {
            if (insertError.code === "23505") continue;
            console.error("Could not record WhatsApp webhook event:", insertError.message);
            return new NextResponse("Could not record event", { status: 500 });
          }

          const statusMap: Record<string, string> = {
            "sent": "SENT",
            "delivered": "DELIVERED",
            "read": "READ",
            "failed": "FAILED",
          };
          const mappedStatus = statusMap[String(metaStatus).toLowerCase()];
          if (!mappedStatus) continue;

          const { data: job } = await supabase
            .from("notification_jobs")
            .select("id, delivery_status")
            .eq("provider_message_id", messageId)
            .maybeSingle();

          if (job) {
            const updateData: Record<string, unknown> = {
              delivery_status: mappedStatus,
            };
            if (mappedStatus === "FAILED") {
              updateData.last_error = `WhatsApp status: ${metaStatus}`;
            }
            if (mappedStatus === "DELIVERED") {
              updateData.delivered_at = new Date().toISOString();
            }

            await supabase
              .from("notification_jobs")
              .update(updateData)
              .eq("id", job.id);

            await supabase.from("notification_attempts").insert({
              job_id: job.id,
              attempt: 0,
              status: mappedStatus,
              error: mappedStatus === "FAILED" ? `WhatsApp status: ${metaStatus}` : null,
              executed_at: new Date().toISOString(),
            });
          }
        }
      }
    }

    return new NextResponse("OK", { status: 200 });
  } catch {
    console.error("WhatsApp webhook parse error");
    return new NextResponse("Bad request", { status: 400 });
  }
}
