import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

const id = z.string().uuid();
const actions = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("note"),
    enquiry_id: id,
    body: z.string().trim().min(1).max(5000),
  }),
  z.object({
    action: z.literal("enquiry"),
    id,
    status: z.enum([
      "NEW",
      "IN_REVIEW",
      "CONTACTED",
      "FOLLOW_UP",
      "QUALIFIED",
      "CONVERTED",
      "CLOSED",
      "NOT_INTERESTED",
      "ARCHIVED",
    ]),
    priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
    assigned_to: id.nullable(),
  }),
  z.object({
    action: z.literal("task"),
    enquiry_id: id,
    title: z.string().trim().min(1).max(200),
    due_at: z.iso.datetime({ offset: true }).optional(),
    assigned_to: id.nullable(),
    reminder_minutes: z.number().int().min(0).max(10080),
  }),
  z.object({
    action: z.literal("task_update"),
    id,
    status: z.enum(["PENDING", "COMPLETED", "CANCELLED"]),
    due_at: z.iso.datetime({ offset: true }),
  }),
  z.object({
    action: z.literal("read"),
    id: id.optional(),
    unread: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("preferences"),
    in_app: z.boolean(),
    daily_summary: z.boolean(),
    weekly_summary: z.boolean(),
    timezone: z.string().refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid timezone"),
    summary_hour: z.number().int().min(0).max(23),
    sla_hours: z.number().int().min(1).max(168),
  }),
  z.object({
    action: z.literal("business"),
    business_name: z.string().trim().min(1).max(100),
    office_address: z.string().max(500),
    public_email: z.union([z.email(), z.literal("")]),
    public_phone: z.string().max(25),
    timezone: z.string().refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }),
    followup_hours: z.number().int().min(1).max(720),
  }),
  z.object({
    action: z.literal("profile"),
    full_name: z.string().trim().min(1).max(100),
  }),
]);
const unavailable = () =>
  NextResponse.json(
    {
      error:
        "Operations could not be loaded. Verify the operations migration and database permissions.",
    },
    { status: 503 },
  );
export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin)
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 401 },
    );
  const db = await createClient();
  const view = request.nextUrl.searchParams.get("view") || "crm";
  if (view === "notifications") {
    const [notifications, jobs, runs, preferences] = await Promise.all([
      db
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      db
        .from("notification_jobs")
        .select("id,category,status,attempts,last_error,due_at")
        .order("created_at", { ascending: false })
        .limit(30),
      db
        .from("automation_runs")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(10),
      db
        .from("notification_preferences")
        .select("*")
        .eq("user_id", admin.user!.id)
        .maybeSingle(),
    ]);
    if (notifications.error || jobs.error || runs.error || preferences.error)
      return unavailable();
    return NextResponse.json({
      notifications: notifications.data,
      jobs: jobs.data,
      runs: runs.data,
      preferences: preferences.data,
    });
  }
  if (view === "settings") {
    const { data, error } = await db
      .from("business_settings")
      .select("*")
      .single();
    if (error) return unavailable();
    return NextResponse.json({
      business: data,
      profile: admin.profile,
      emailConfigured: false,
    });
  }
  if (view === "analytics") {
    const end = new Date(request.nextUrl.searchParams.get("end") || Date.now());
    const start = new Date(
      request.nextUrl.searchParams.get("start") || Date.now() - 30 * 86400000,
    );
    if (
      !Number.isFinite(+start) ||
      !Number.isFinite(+end) ||
      end < start ||
      +end - +start > 366 * 86400000
    )
      return NextResponse.json(
        { error: "Choose a valid date range of at most one year." },
        { status: 400 },
      );
    const [enquiries, tasks, activity] = await Promise.all([
      db
        .from("enquiries")
        .select("created_at,status,project_slug")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString())
        .limit(10000),
      db
        .from("enquiry_tasks")
        .select("status,created_at")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString())
        .limit(10000),
      db
        .from("activity_logs")
        .select("action,created_at")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString())
        .limit(10000),
    ]);
    if (enquiries.error || tasks.error || activity.error) return unavailable();
    return NextResponse.json({
      enquiries: enquiries.data,
      tasks: tasks.data,
      activity: activity.data,
      start,
      end,
      truncated: [enquiries.data, tasks.data, activity.data].some(
        (rows) => rows.length === 10000,
      ),
    });
  }
  if (!["crm", "tasks"].includes(view))
    return NextResponse.json({ error: "Unknown view" }, { status: 400 });
  const [enquiries, tasks, notes, activity, assignees] = await Promise.all([
    db
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
    db.from("enquiry_tasks").select("*").order("due_at").limit(1000),
    db
      .from("enquiry_notes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000),
    db
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000),
    db
      .from("profiles")
      .select("id,full_name")
      .in("role", ["admin", "superadmin"]),
  ]);
  if (
    [enquiries, tasks, notes, activity, assignees].some(
      (result) => result.error,
    )
  )
    return unavailable();
  return NextResponse.json({
    enquiries: enquiries.data,
    tasks: tasks.data,
    notes: notes.data,
    activity: activity.data,
    assignees: assignees.data,
    limited: true,
  });
}
export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin)
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 401 },
    );
  const parsed = actions.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid operation" },
      { status: 422 },
    );
  const db = await createClient();
  const action = parsed.data.action;
  const body: Record<string, unknown> = { ...parsed.data };
  delete body.action;
  let error;
  switch (action) {
    case "note":
      ({ error } = await db
        .from("enquiry_notes")
        .insert({ ...body, author_id: admin.user!.id }));
      break;
    case "enquiry": {
      const v = parsed.data;
      ({ error } = await db.rpc("update_enquiry", {
        enquiry_id: v.id,
        next_status: v.status,
        next_priority: v.priority,
        next_assignee: v.assigned_to,
      }));
      break;
    }
    case "task": {
      const { data: settings } = await db
        .from("business_settings")
        .select("followup_hours")
        .single();
      ({ error } = await db
        .from("enquiry_tasks")
        .insert({
          ...body,
          due_at:
            parsed.data.due_at ||
            new Date(
              Date.now() + (settings?.followup_hours || 24) * 3600000,
            ).toISOString(),
        }));
      break;
    }
    case "task_update": {
      const v = parsed.data;
      ({ error } = await db
        .from("enquiry_tasks")
        .update({
          status: v.status,
          due_at: v.due_at,
          updated_at: new Date().toISOString(),
        })
        .eq("id", v.id));
      break;
    }
    case "read": {
      const v = parsed.data;
      let query = db
        .from("notifications")
        .update({ read_at: v.unread ? null : new Date().toISOString() })
        .eq("recipient_id", admin.user!.id);
      if (v.id) query = query.eq("id", v.id);
      ({ error } = await query);
      break;
    }
    case "preferences":
      ({ error } = await db
        .from("notification_preferences")
        .upsert({ ...body, user_id: admin.user!.id }));
      break;
    case "business":
      ({ error } = await db
        .from("business_settings")
        .update(body)
        .eq("id", true));
      break;
    case "profile":
      ({ error } = await db
        .from("profiles")
        .update(body)
        .eq("id", admin.user!.id));
      break;
  }
  if (error)
    return NextResponse.json(
      {
        error:
          error.code === "PGRST202" || error.code === "42P01"
            ? "Apply and verify the operations migration before using this workflow."
            : "The operation could not be saved. Check permitted transitions, required fields and database permissions.",
      },
      { status: 400 },
    );
  return NextResponse.json({ success: true });
}
