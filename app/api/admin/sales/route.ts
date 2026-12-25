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
      .from("sales")
      .select("*, customers(full_name, phone, email), projects(title, slug)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Sales could not be loaded." }, { status: 500 });
    }

    return NextResponse.json({ sales: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Sales could not be loaded." }, { status: 500 });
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
    if (typeof record.project_id !== "string" || !record.project_id.trim()) {
      return NextResponse.json({ error: "project_id is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sales")
      .insert({
        customer_id: record.customer_id.trim(),
        project_id: record.project_id.trim(),
        stage: typeof record.stage === "string" ? record.stage.trim() : "LEAD",
        agreed_price: typeof record.agreed_price === "number" ? record.agreed_price : null,
        booking_date: typeof record.booking_date === "string" ? record.booking_date.trim() : null,
        assigned_to: typeof record.assigned_to === "string" ? record.assigned_to.trim() : null,
        notes: typeof record.notes === "string" ? record.notes.trim() : null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Sale could not be created." }, { status: 400 });
    }

    return NextResponse.json({ sale: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Sale could not be created." }, { status: 500 });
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

    // Load current sale for transition validation
    const { data: current, error: currentError } = await supabase
      .from("sales")
      .select("stage")
      .eq("id", record.id.trim())
      .single();

    if (currentError || !current) {
      return NextResponse.json({ error: "Sale not found." }, { status: 404 });
    }

    const validTransitions: Record<string, string[]> = {
      LEAD: ["NEGOTIATION", "CLOSED_LOST"],
      NEGOTIATION: ["BOOKED", "CLOSED_LOST"],
      BOOKED: ["CLOSED_WON", "CLOSED_LOST"],
      CLOSED_WON: [],
      CLOSED_LOST: [],
    };

    const updateData: Record<string, unknown> = {};
    if (typeof record.stage === "string") {
      const nextStage = record.stage.trim();
      const currentStage = current.stage;
      if (nextStage !== currentStage && !validTransitions[currentStage]?.includes(nextStage)) {
        return NextResponse.json({ error: `Invalid transition from ${currentStage} to ${nextStage}.` }, { status: 400 });
      }
      updateData.stage = nextStage;
    }
    if (typeof record.agreed_price === "number") updateData.agreed_price = record.agreed_price;
    if (typeof record.notes === "string") updateData.notes = record.notes.trim();
    if (typeof record.assigned_to === "string") updateData.assigned_to = record.assigned_to.trim();

    const { data, error } = await supabase
      .from("sales")
      .update(updateData)
      .eq("id", record.id.trim())
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Sale could not be updated." }, { status: 400 });
    }

    return NextResponse.json({ sale: data });
  } catch {
    return NextResponse.json({ error: "Sale could not be updated." }, { status: 500 });
  }
}
