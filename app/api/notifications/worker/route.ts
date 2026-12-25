// Secure server-side worker endpoint for notification queue processing
// This endpoint should only be called by authorized internal services (service-role, admin, or internal workers)
// Never expose service-role credentials or provider secrets to clients.

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timingSafeEqual } from "crypto";

// Timing-safe comparison using Node.js crypto.timingSafeEqual
// Handles unequal buffer lengths safely to prevent information leakage
function verifyToken(token: string): boolean {
  const workerSecret = process.env.WORKER_SECRET;
  if (!workerSecret) {
    return false;
  }
  const secretBuffer = Buffer.from(workerSecret, "utf8");
  const tokenBuffer = Buffer.from(token, "utf8");

  // If lengths differ, compare against a dummy buffer of the same length as secret
  // to prevent timing attacks that reveal secret length
  if (tokenBuffer.length !== secretBuffer.length) {
    const dummyBuffer = Buffer.alloc(secretBuffer.length);
    timingSafeEqual(dummyBuffer, secretBuffer);
    return false;
  }

  try {
    return timingSafeEqual(tokenBuffer, secretBuffer);
  } catch {
    return false;
  }
}

function readBearerToken(request: NextRequest): string {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return "";
  const parts = authHeader.split(" ");
  if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
    return parts[1];
  }
  return "";
}

type ProviderJob = {
  id: string;
  event_key: string;
  recipient_id: string;
  category: string;
  title: string;
  body: string;
  status: string;
  attempts: number | null;
  max_retries: number | null;
  channel: string;
  due_at: string;
  metadata: Record<string, unknown> | null;
};

type ProviderSendResult = {
  success: boolean;
  retryable: boolean;
  error: string | null;
  providerMessageId: string | null;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderTemplate(body: string, variables: Record<string, string>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    return variables[key] ?? match;
  });
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

async function sendEmail(
  job: ProviderJob,
  recipientEmail: string | null,
): Promise<ProviderSendResult> {
  if (!process.env.RESEND_API_KEY) {
    return { success: false, retryable: false, error: "EMAIL provider is not configured", providerMessageId: null };
  }
  if (!recipientEmail) {
    return { success: false, retryable: false, error: "Recipient email not found", providerMessageId: null };
  }

  const metadata = (job.metadata ?? {}) as Record<string, unknown>;
  const variables = (metadata.variables as Record<string, string> | undefined) ?? {};
  const textBody = renderTemplate(job.body || "", variables);
  const htmlBody = `<div style="font-family:Arial,sans-serif;white-space:pre-wrap">${escapeHtml(textBody)}</div>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": job.event_key,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "onboarding@viruksham-estates.com",
        to: recipientEmail,
        subject: job.title || "Viruksham Estates Notification",
        html: htmlBody,
        text: textBody,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        success: false,
        retryable: isRetryableStatus(response.status),
        error: data?.error?.message || `Resend send failed (HTTP ${response.status})`,
        providerMessageId: null,
      };
    }

    return {
      success: true,
      retryable: false,
      error: null,
      providerMessageId: data?.id || null,
    };
  } catch (error) {
    return {
      success: false,
      retryable: true,
      error: error instanceof Error ? error.message : "Resend send error",
      providerMessageId: null,
    };
  }
}

async function sendWhatsApp(
  job: ProviderJob,
  recipientPhone: string | null,
): Promise<ProviderSendResult> {
  if (!process.env.META_WHATSAPP_ACCESS_TOKEN || !process.env.META_WHATSAPP_PHONE_NUMBER_ID) {
    return { success: false, retryable: false, error: "WHATSAPP provider is not configured", providerMessageId: null };
  }
  if (!recipientPhone) {
    return { success: false, retryable: false, error: "Recipient phone number not found", providerMessageId: null };
  }

  const metadata = (job.metadata ?? {}) as Record<string, unknown>;
  const variables = (metadata.variables as Record<string, string> | undefined) ?? {};
  const templateKey = (metadata.template_key as string | undefined) || "enquiry_acknowledgement";
  const graphVersion = process.env.META_GRAPH_API_VERSION || "v21.0";
  const phoneNumberId = process.env.META_WHATSAPP_PHONE_NUMBER_ID;

  try {
    const response = await fetch(
      `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.META_WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipientPhone.replace(/^whatsapp:/i, ""),
          type: "template",
          template: {
            name: templateKey,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: Object.values(variables).map((value) => ({ type: "text", text: String(value) })),
              },
            ],
          },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        success: false,
        retryable: isRetryableStatus(response.status),
        error: data?.error?.message || `WhatsApp send failed (HTTP ${response.status})`,
        providerMessageId: null,
      };
    }

    return {
      success: true,
      retryable: false,
      error: null,
      providerMessageId: data?.messages?.[0]?.id || null,
    };
  } catch (error) {
    return {
      success: false,
      retryable: true,
      error: error instanceof Error ? error.message : "WhatsApp send error",
      providerMessageId: null,
    };
  }
}

export async function POST(request: NextRequest) {
  if (!verifyToken(readBearerToken(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    console.error("Admin client not configured.");
    return NextResponse.json({ error: "Admin client not configured" }, { status: 500 });
  }

  let batchSize = 50;
  try {
    const body = await request.json().catch(() => ({}));
    const requested = typeof body?.batch_size === "number" ? body.batch_size : body?.batchSize;
    if (typeof requested === "number" && Number.isFinite(requested)) {
      batchSize = Math.max(1, Math.min(500, Math.floor(requested)));
    }
  } catch {
    // Use default batch size
  }

  try {
    // Step 1: Process IN_APP notification jobs using the DB function.
    const { data: dbResult, error: dbError } = await supabase.rpc("process_notification_jobs", {
      batch_size: batchSize,
    });
    if (dbError) {
      console.error("DB notification processing error:", dbError.message);
    }

    // Step 2: Process provider jobs (EMAIL, WHATSAPP) with consent enforcement.
    const { data: providerJobs, error: jobsError } = await supabase
      .from("notification_jobs")
      .select("*")
      .in("status", ["PENDING", "QUEUED"])
      .lte("due_at", new Date().toISOString())
      .in("channel", ["EMAIL", "WHATSAPP"])
      .order("due_at", { ascending: true })
      .limit(batchSize);

    if (jobsError) {
      console.error("Provider job lookup failed:", jobsError.message);
      return NextResponse.json({ error: "Could not load provider jobs" }, { status: 500 });
    }

    if (!providerJobs || providerJobs.length === 0) {
      return NextResponse.json({
        success: true,
        dbResult,
        providerJobsProcessed: 0,
        providerResult: null,
      });
    }

    const providerResults: Array<{
      jobId: string;
      channel: string;
      success: boolean;
      error: string | null;
    }> = [];

    for (const rawJob of providerJobs as ProviderJob[]) {
      // Atomic claim: only one worker can move the job out of PENDING/QUEUED.
      const { data: claimed } = await supabase
        .from("notification_jobs")
        .update({
          status: "PROCESSING",
          processing_started_at: new Date().toISOString(),
        })
        .eq("id", rawJob.id)
        .in("status", ["PENDING", "QUEUED"])
        .select("id");

      if (!claimed || claimed.length === 0) continue;

      const job = rawJob;
      const metadata = (job.metadata ?? {}) as Record<string, unknown>;
      const upperCategory = (job.category || "").toUpperCase();
      const isMarketing =
        metadata.purpose === "MARKETING" ||
        upperCategory.includes("MARKETING") ||
        upperCategory.includes("PROMO");

      let consentOk = true;
      let consentReason = "Transactional message";

      if (isMarketing) {
        const { data: customer } = await supabase
          .from("customers")
          .select("id")
          .eq("profile_id", job.recipient_id)
          .maybeSingle();

        if (!customer?.id) {
          consentOk = false;
          consentReason = "No customer associated with recipient profile";
        } else {
          const { data: hasConsent, error: consentError } = await supabase.rpc("has_marketing_consent", {
            p_customer_id: customer.id,
            p_channel: job.channel,
          });

          if (consentError) {
            consentOk = false;
            consentReason = "Consent check failed";
          } else if (hasConsent !== true) {
            consentOk = false;
            consentReason = "Missing or withdrawn marketing consent";
          } else {
            consentOk = true;
            consentReason = "Marketing consent granted";
          }
        }
      }

      if (!consentOk) {
        const now = new Date().toISOString();
        await supabase
          .from("notification_jobs")
          .update({
            status: "SKIPPED",
            last_error: consentReason,
            consent_checked: true,
            consent_result: consentReason,
            processing_completed_at: now,
          })
          .eq("id", job.id);

        await supabase.from("notification_attempts").insert({
          job_id: job.id,
          attempt: (job.attempts || 0) + 1,
          status: "SKIPPED",
          error: consentReason,
          executed_at: now,
        });

        providerResults.push({
          jobId: job.id,
          channel: job.channel,
          success: false,
          error: consentReason,
        });
        continue;
      }

      // Recipient contact details: profile email + customer record for phone/email.
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", job.recipient_id)
        .maybeSingle();
      const { data: customer } = await supabase
        .from("customers")
        .select("email, phone")
        .eq("profile_id", job.recipient_id)
        .maybeSingle();

      const providerResult = job.channel === "EMAIL"
        ? await sendEmail(job, profile?.email || customer?.email || null)
        : job.channel === "WHATSAPP"
          ? await sendWhatsApp(job, customer?.phone || null)
          : { success: false, retryable: false, error: `Unsupported channel: ${job.channel}`, providerMessageId: null };

      const attempts = (job.attempts || 0) + 1;
      const maxRetries = job.max_retries || 5;
      const now = new Date().toISOString();
      let jobStatus: "DELIVERED" | "PENDING" | "FAILED";
      let deliveryStatus: "SENT" | "RETRYING" | "FAILED";
      let retryDueAt: string | undefined;

      if (providerResult.success) {
        jobStatus = "DELIVERED";
        deliveryStatus = "SENT";
      } else if (providerResult.retryable && attempts < maxRetries) {
        jobStatus = "PENDING";
        deliveryStatus = "RETRYING";
        const backoffMinutes = Math.min(60, Math.pow(2, attempts - 1));
        retryDueAt = new Date(Date.now() + backoffMinutes * 60_000).toISOString();
      } else {
        jobStatus = "FAILED";
        deliveryStatus = "FAILED";
      }

      const updateData: Record<string, unknown> = {
        status: jobStatus,
        delivery_status: deliveryStatus,
        provider_message_id: providerResult.providerMessageId,
        last_error: providerResult.error,
        attempts,
        consent_checked: true,
        consent_result: consentReason,
        processing_completed_at: now,
      };
      if (jobStatus === "DELIVERED") updateData.delivered_at = now;
      if (retryDueAt) {
        updateData.due_at = retryDueAt;
        updateData.processing_started_at = null;
      }

      await supabase.from("notification_jobs").update(updateData).eq("id", job.id);

      await supabase.from("notification_attempts").insert({
        job_id: job.id,
        attempt: attempts,
        status: providerResult.success ? "DELIVERED" : (jobStatus === "PENDING" ? "RETRYING" : "FAILED"),
        error: providerResult.error,
        executed_at: now,
      });

      providerResults.push({
        jobId: job.id,
        channel: job.channel,
        success: providerResult.success,
        error: providerResult.error,
      });
    }

    const providerProcessed = providerResults.length;

    return NextResponse.json({
      success: true,
      dbResult,
      providerJobsProcessed: providerProcessed,
      providerResult: {
        total: providerProcessed,
        succeeded: providerResults.filter((r) => r.success).length,
        failed: providerResults.filter((r) => !r.success).length,
        errors: providerResults.filter((r) => !r.success).map((r) => ({
          jobId: r.jobId,
          error: r.error,
        })),
      },
    });
  } catch (e) {
    console.error("Worker exception:", e instanceof Error ? e.message : "Unknown error");
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  // GET is read-only: health check only, no job processing
  if (!verifyToken(readBearerToken(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    status: "ok",
    message: "Notification worker endpoint is active",
    timestamp: new Date().toISOString(),
  });
}
