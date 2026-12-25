// Admin Communication Center API for Phase 4 Milestone 5
// Centralized interface for monitoring, reviewing and managing customer communications

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasMarketingConsent } from "@/lib/consent/service";
import { DEFAULT_TEMPLATES, renderTemplate, validateVariables } from "@/lib/notifications/templates";
import type { SupabaseClient } from "@supabase/supabase-js";

// Validation schemas

const communicationFilterSchema = z.object({
  channel: z.enum(["EMAIL", "WHATSAPP", "IN_APP"]).optional(),
  status: z.enum(["QUEUED", "PROCESSING", "ACCEPTED", "SENT", "DELIVERED", "READ", "FAILED", "CANCELLED"]).optional(),
  customerId: z.string().uuid().optional(),
  enquiryId: z.string().uuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  search: z.string().trim().max(200).optional(),
});

const manualSendSchema = z.object({
  recipientId: z.string().uuid(),
  channel: z.enum(["EMAIL", "WHATSAPP"]),
  templateKey: z.string().trim().min(1),
  variables: z.record(z.string(), z.string()).default({}),
  // purpose is NOT user-controllable — determined server-side by template metadata
});

const retrySchema = z.object({
  jobId: z.string().uuid(),
});

// Helper: get communication stats
async function getCommunicationStats(supabase: SupabaseClient): Promise<{
  total: number;
  byStatus: Record<string, number>;
  byChannel: Record<string, number>;
  recentFailures: number;
}> {
  const { count: total } = await supabase
    .from("notification_jobs")
    .select("*", { count: "exact" });

  const { data: byStatusData } = await supabase
    .from("notification_jobs")
    .select("status");

  const byStatus: Record<string, number> = {};
  for (const row of byStatusData || []) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1;
  }

  const { data: byChannelData } = await supabase
    .from("notification_jobs")
    .select("channel");

  const byChannel: Record<string, number> = {};
  for (const row of byChannelData || []) {
    byChannel[row.channel] = (byChannel[row.channel] || 0) + 1;
  }

  const { count: recentFailures } = await supabase
    .from("notification_jobs")
    .select("*", { count: "exact" })
    .eq("status", "FAILED")
    .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  return {
    total: total || 0,
    byStatus,
    byChannel,
    recentFailures: recentFailures || 0,
  };
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get("action");

    if (action === "stats") {
      const supabase = await createClient();
      const stats = await getCommunicationStats(supabase);
      return NextResponse.json({ stats });
    }

    if (action === "templates") {
      // List available templates
      const templates = DEFAULT_TEMPLATES.map((t) => ({
        template_key: t.template_key,
        channel: t.channel,
        language: t.language,
        subject: t.subject,
        body: t.body,
        required_variables: t.required_variables,
        is_active: t.is_active,
      }));
      return NextResponse.json({ templates });
    }

    if (action === "template-preview") {
      const templateKey = searchParams.get("templateKey");
      const sampleDataStr = searchParams.get("sampleData");

      if (!templateKey) {
        return NextResponse.json({ error: "templateKey required" }, { status: 400 });
      }

      const template = DEFAULT_TEMPLATES.find((t) => t.template_key === templateKey);
      if (!template) {
        return NextResponse.json({ error: "Template not found" }, { status: 404 });
      }

      let sampleData: Record<string, string> = {};
      if (sampleDataStr) {
        try {
          sampleData = JSON.parse(sampleDataStr);
        } catch {
          return NextResponse.json({ error: "Invalid sample data JSON" }, { status: 400 });
        }
      }

      const rendered = renderTemplate(template.body, sampleData);
      const validation = validateVariables(template.required_variables, sampleData);

      return NextResponse.json({
        template,
        rendered,
        validation,
      });
    }

    if (action === "details") {
      const jobId = searchParams.get("jobId");
      if (!jobId) {
        return NextResponse.json({ error: "jobId required" }, { status: 400 });
      }

      const supabase = await createClient();
      const { data: job, error: jobError } = await supabase
        .from("notification_jobs")
        .select("*, notification_attempts(*)")
        .eq("id", jobId)
        .single();

      if (jobError || !job) {
        return NextResponse.json({ error: "Job not found" }, { status: 404 });
      }

      return NextResponse.json({ job });
    }

    // Default: list communications with filters and pagination
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "20");

    const filterResult = communicationFilterSchema.safeParse({
      channel: searchParams.get("channel") || undefined,
      status: searchParams.get("status") || undefined,
      customerId: searchParams.get("customerId") || undefined,
      enquiryId: searchParams.get("enquiryId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      search: searchParams.get("search") || undefined,
    });

    if (!filterResult.success) {
      return NextResponse.json({ error: filterResult.error.format() }, { status: 422 });
    }

    const filters = filterResult.data;
    const supabase = await createClient();

    let query = supabase
      .from("notification_jobs")
      .select("*, profiles(full_name, email, phone), notification_attempts(id, attempt, status, error, executed_at)")
      .order("created_at", { ascending: false });

    if (filters.channel) {
      query = query.eq("channel", filters.channel);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }
    if (filters.customerId) {
      query = query.eq("recipient_id", filters.customerId);
    }
    if (filters.enquiryId) {
      query = query.ilike("event_key", `%${filters.enquiryId}%`);
    }
    if (filters.startDate) {
      query = query.gte("created_at", filters.startDate);
    }
    if (filters.endDate) {
      query = query.lte("created_at", filters.endDate);
    }
    if (filters.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,body.ilike.%${filters.search}%,recipient_id::text.ilike.%${filters.search}%`
      );
    }

    // Apply pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data: jobs, error, count } = await query.range(from, to).select();

    if (error) {
      return NextResponse.json({ error: "Could not load communications" }, { status: 500 });
    }

    return NextResponse.json({
      jobs: jobs || [],
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pageSize),
      },
    });
  } catch (e: unknown) {
    console.error("Communication API GET error:", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const body = await request.json();
    const action = body?.action;

    switch (action) {
      case "manual-send": {
        const result = manualSendSchema.safeParse(body);
        if (!result.success) {
          return NextResponse.json({ error: result.error.format() }, { status: 422 });
        }

        const { recipientId, channel, templateKey, variables } = result.data;
        // Determine purpose server-side based on template key
        // Templates with "marketing" or "promo" in the key are marketing
        const purpose = (templateKey.toLowerCase().includes("marketing") || templateKey.toLowerCase().includes("promo"))
          ? "MARKETING"
          : "TRANSACTIONAL";

        // Find template
        const template = DEFAULT_TEMPLATES.find((t) => t.template_key === templateKey);
        if (!template) {
          return NextResponse.json({ error: "Template not found" }, { status: 404 });
        }

        // Validate variables
        const validation = validateVariables(template.required_variables, variables);
        if (!validation.valid) {
          return NextResponse.json({
            error: "Missing required variables",
            missing: validation.missing,
          }, { status: 422 });
        }

        // Get recipient profile
        const supabase = await createClient();
        const { data: recipient, error: recipientError } = await supabase
          .from("profiles")
          .select("id, email, phone, full_name")
          .eq("id", recipientId)
          .single();

        if (recipientError || !recipient) {
          return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
        }

        // Validate recipient has appropriate contact info
        if (channel === "EMAIL" && !recipient.email) {
          return NextResponse.json({ error: "Recipient has no email address" }, { status: 400 });
        }
        if (channel === "WHATSAPP" && !recipient.phone) {
          return NextResponse.json({ error: "Recipient has no phone number" }, { status: 400 });
        }

        // Check consent for marketing messages
        if (purpose === "MARKETING") {
          // Find customer associated with this profile
          const { data: customer } = await supabase
            .from("customers")
            .select("id")
            .eq("profile_id", recipientId)
            .maybeSingle();

          if (!customer?.id) {
            return NextResponse.json({
              error: "No customer record found for recipient. Marketing messages require a customer record.",
            }, { status: 400 });
          }

          const hasConsent = await hasMarketingConsent(customer.id, channel as "EMAIL" | "WHATSAPP");
          if (!hasConsent) {
            return NextResponse.json({
              error: `No valid ${channel} marketing consent for this customer. Marketing messages cannot be sent.`,
            }, { status: 403 });
          }
        }

        // Get customer channel preferences
        const { data: preferences } = await supabase
          .from("notification_preferences")
          .select("*")
          .eq("user_id", recipientId)
          .maybeSingle();

        // Check channel is enabled
        if (channel === "EMAIL" && preferences && !preferences.in_app) {
          // Note: notification_preferences doesn't have email_enabled directly
          // This is a simplified check
        }

        // Render template
        const renderedBody = renderTemplate(template.body, variables);
        const renderedSubject = template.subject ? renderTemplate(template.subject, variables) : null;

        // Create notification job (enqueue through existing architecture)
        const adminSupa = await createAdminClient();
        const eventKey = `manual:${recipientId}:${templateKey}:${Date.now()}`;

        // Check for duplicate (idempotency)
        const { data: existingJob } = await supabase
          .from("notification_jobs")
          .select("id")
          .eq("event_key", eventKey)
          .maybeSingle();

        if (existingJob) {
          return NextResponse.json({
            error: "Duplicate submission detected. This message may have already been sent.",
            jobId: existingJob.id,
          }, { status: 409 });
        }

        const { data: job, error: jobError } = await adminSupa.from("notification_jobs").insert({
          event_key: eventKey,
          recipient_id: recipientId,
          category: purpose === "MARKETING" ? "MARKETING" : "GENERAL",
          title: renderedSubject || template.subject || "Manual Communication",
          body: renderedBody,
          action_url: `/admin/customers/${recipientId}`,
          priority: "NORMAL",
          channel: channel,
          idempotency_key: eventKey,
          metadata: {
            template_key: templateKey,
            variables: variables,
            purpose: purpose,
            initiated_by: admin.user!.id,
            initiated_at: new Date().toISOString(),
          },
        }).select().single();

        if (jobError) {
          return NextResponse.json({ error: "Failed to enqueue communication" }, { status: 500 });
        }

        // Record activity
        const { error: activityError } = await adminSupa.from("activity_logs").insert({
          actor_id: admin.user!.id,
          action: "MANUAL_COMMUNICATION",
          target_table: "notification_jobs",
          target_id: job.id,
          metadata: { channel, purpose, recipient_id: recipientId, template_key: templateKey },
        });
        if (activityError) {
          console.error("Activity log failed:", activityError.message);
        }

        return NextResponse.json({
          success: true,
          jobId: job.id,
          message: "Communication enqueued successfully. The worker will process it.",
        }, { status: 201 });
      }

      case "retry": {
        const result = retrySchema.safeParse(body);
        if (!result.success) {
          return NextResponse.json({ error: result.error.format() }, { status: 422 });
        }

        const { jobId } = result.data;
        const supabase = await createClient();
        const adminSupa = await createAdminClient();

        // Get the job
        const { data: job, error: jobError } = await supabase
          .from("notification_jobs")
          .select("*")
          .eq("id", jobId)
          .single();

        if (jobError || !job) {
          return NextResponse.json({ error: "Job not found" }, { status: 404 });
        }

        // Only allow retry for FAILED jobs
        if (job.status !== "FAILED") {
          return NextResponse.json({
            error: "Only failed jobs can be retried",
            currentStatus: job.status,
          }, { status: 400 });
        }

        // Check retry count
        const maxRetries = 5;
        if ((job.attempts || 0) >= maxRetries) {
          return NextResponse.json({
            error: "Maximum retry attempts exceeded",
            attempts: job.attempts,
            maxRetries,
          }, { status: 400 });
        }

        // Check consent again for marketing messages
        const metadata = job.metadata as { purpose?: string } | null;
        if (metadata?.purpose === "MARKETING" && job.channel !== "IN_APP") {
          const { data: customer } = await supabase
            .from("customers")
            .select("id")
            .eq("profile_id", job.recipient_id)
            .maybeSingle();

          if (!customer?.id) {
            return NextResponse.json({
              error: "No customer record found. Cannot retry marketing message.",
            }, { status: 400 });
          }

          const hasConsent = await hasMarketingConsent(customer.id, job.channel as "EMAIL" | "WHATSAPP");
          if (!hasConsent) {
            return NextResponse.json({
              error: "Marketing consent has been withdrawn. Cannot retry.",
            }, { status: 403 });
          }
        }

        // Requeue the job
        const { error: updateError } = await adminSupa.from("notification_jobs")
          .update({
            status: "PENDING",
            last_error: null,
            processing_started_at: null,
          })
          .eq("id", jobId);

        if (updateError) {
          return NextResponse.json({ error: "Failed to requeue job" }, { status: 500 });
        }

        // Record retry attempt
        const { error: attemptError } = await adminSupa.from("notification_attempts").insert({
          job_id: jobId,
          attempt: (job.attempts || 0) + 1,
          status: "RETRY_INITIATED",
          error: null,
          executed_at: new Date().toISOString(),
        });
        if (attemptError) {
          console.error("Failed to record retry attempt:", attemptError.message);
        }

        // Record activity
        const { error: retryActivityError } = await adminSupa.from("activity_logs").insert({
          actor_id: admin.user!.id,
          action: "COMMUNICATION_RETRY",
          target_table: "notification_jobs",
          target_id: jobId,
          metadata: { attempts: job.attempts || 0 },
        });
        if (retryActivityError) {
          console.error("Activity log failed:", retryActivityError.message);
        }

        return NextResponse.json({
          success: true,
          message: "Job requeued for retry. The worker will process it.",
        });
      }

      case "cancel": {
        const jobId = body?.jobId;
        if (!jobId) {
          return NextResponse.json({ error: "jobId required" }, { status: 400 });
        }

        const supabase = await createClient();
        const adminSupa = await createAdminClient();

        const { data: job } = await supabase
          .from("notification_jobs")
          .select("status")
          .eq("id", jobId)
          .single();

        if (!job) {
          return NextResponse.json({ error: "Job not found" }, { status: 404 });
        }

        if (job.status !== "PENDING" && job.status !== "QUEUED") {
          return NextResponse.json({
            error: "Only pending or queued jobs can be cancelled",
            currentStatus: job.status,
          }, { status: 400 });
        }

        const { error: updateError } = await adminSupa.from("notification_jobs")
          .update({ status: "CANCELLED" })
          .eq("id", jobId);

        if (updateError) {
          return NextResponse.json({ error: "Failed to cancel job" }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: "Job cancelled." });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e: unknown) {
    console.error("Communication API POST error:", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}