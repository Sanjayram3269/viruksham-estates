import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_visits")
      .select("*, customers(full_name, phone), projects(title, slug)")
      .order("scheduled_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Site visits could not be loaded." }, { status: 500 });
    }

    return NextResponse.json({ visits: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Site visits could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    if (typeof record.customer_id !== "string" || !record.customer_id.trim()) {
      return NextResponse.json({ error: "customer_id is required." }, { status: 400 });
    }
    if (typeof record.scheduled_at !== "string" || !record.scheduled_at.trim()) {
      return NextResponse.json({ error: "scheduled_at is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_visits")
      .insert({
        customer_id: record.customer_id.trim(),
        project_id: typeof record.project_id === "string" ? record.project_id.trim() : null,
        scheduled_at: record.scheduled_at.trim(),
        assigned_to: typeof record.assigned_to === "string" ? record.assigned_to.trim() : null,
        status: typeof record.status === "string" ? record.status.trim() : "SCHEDULED",
        feedback: typeof record.feedback === "string" ? record.feedback.trim() : null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Site visit could not be created." }, { status: 400 });
    }

    return NextResponse.json({ visit: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Site visit could not be created." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    const record = body as Record<string, unknown>;
    if (typeof record.id !== "string" || !record.id.trim()) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const updateData: Record<string, unknown> = {};
    if (typeof record.status === "string") updateData.status = record.status.trim();
    if (typeof record.feedback === "string") updateData.feedback = record.feedback.trim();
    if (typeof record.scheduled_at === "string") updateData.scheduled_at = record.scheduled_at.trim();
    if (typeof record.assigned_to === "string") updateData.assigned_to = record.assigned_to.trim();

    const { data, error } = await supabase
      .from("site_visits")
      .update(updateData)
      .eq("id", record.id.trim())
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Site visit could not be updated." }, { status: 400 });
    }

    return NextResponse.json({ visit: data });
  } catch {
    return NextResponse.json({ error: "Site visit could not be updated." }, { status: 500 });
  }
}
