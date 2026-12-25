import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const customerId = request.nextUrl.searchParams.get("customerId");
    const status = request.nextUrl.searchParams.get("status");
    const overdue = request.nextUrl.searchParams.get("overdue");

    const supabase = await createClient();
    let query = supabase
      .from("followups")
      .select("*, customers(full_name, phone, email), profiles(full_name)")
      .order("due_date", { ascending: true });

    if (customerId) {
      query = query.eq("customer_id", customerId);
    }
    if (status) {
      query = query.eq("status", status);
    }
    if (overdue === "true") {
      query = query.lt("due_date", new Date().toISOString()).eq("status", "PENDING");
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: "Follow-ups could not be loaded." }, { status: 500 });
    }

    return NextResponse.json({ followups: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Follow-ups could not be loaded." }, { status: 500 });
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
    if (typeof record.title !== "string" || !record.title.trim()) {
      return NextResponse.json({ error: "title is required." }, { status: 400 });
    }
    if (typeof record.due_date !== "string" || !record.due_date.trim()) {
      return NextResponse.json({ error: "due_date is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("followups")
      .insert({
        customer_id: record.customer_id.trim(),
        assigned_to: typeof record.assigned_to === "string" ? record.assigned_to.trim() : null,
        title: record.title.trim(),
        due_date: record.due_date.trim(),
        status: typeof record.status === "string" ? record.status.trim() : "PENDING",
        notes: typeof record.notes === "string" ? record.notes.trim() : null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Follow-up could not be created." }, { status: 400 });
    }

    return NextResponse.json({ followup: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Follow-up could not be created." }, { status: 500 });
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
    if (typeof record.title === "string") updateData.title = record.title.trim();
    if (typeof record.notes === "string") updateData.notes = record.notes.trim();
    if (typeof record.assigned_to === "string") updateData.assigned_to = record.assigned_to.trim();
    if (typeof record.due_date === "string") updateData.due_date = record.due_date.trim();

    const { data, error } = await supabase
      .from("followups")
      .update(updateData)
      .eq("id", record.id.trim())
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Follow-up could not be updated." }, { status: 400 });
    }

    return NextResponse.json({ followup: data });
  } catch {
    return NextResponse.json({ error: "Follow-up could not be updated." }, { status: 500 });
  }
}
