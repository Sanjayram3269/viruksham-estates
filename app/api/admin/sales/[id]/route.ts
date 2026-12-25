import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

type Sale = {
  id: string;
  customer_id: string;
  project_id: string;
  stage: string;
  agreed_price: number | null;
  booking_date: string | null;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  customer?: { full_name: string; phone: string | null; email: string | null };
  project?: { title: string; slug: string };
};

type SaleWithHistory = Sale & {
  previous_stage?: string;
  stage_changed_at?: string;
};

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sales")
      .select(`
        *,
        customers(full_name, phone, email),
        projects(title, slug)
      `)
      .eq("id", (await params).id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Sale not found." }, { status: 404 });
    }

    return NextResponse.json({ sale: data as Sale });
  } catch {
    return NextResponse.json({ error: "Sale could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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
    const supabase = await createClient();

    // Load current sale for transition validation
    const { data: current, error: currentError } = await supabase
      .from("sales")
      .select("stage")
      .eq("id", (await params).id)
      .single();

    if (currentError || !current) {
      return NextResponse.json({ error: "Sale not found." }, { status: 404 });
    }

    // Valid stage transitions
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

      if (nextStage !== currentStage) {
        if (!validTransitions[currentStage]?.includes(nextStage)) {
          return NextResponse.json({ error: `Invalid transition from ${currentStage} to ${nextStage}.` }, { status: 400 });
        }
        updateData.stage = nextStage;

        // Record stage change in activity logs
        try {
          await supabase
            .from("activity_logs")
            .insert({
              actor_id: admin.user?.id || null,
              action: "SALE_STAGE_CHANGED",
              target_table: "sales",
              target_id: (await params).id,
              metadata: JSON.stringify({
                from: currentStage,
                to: nextStage,
                sale_id: (await params).id,
              }),
            });
        } catch {
          // Activity log failure doesn't block the sale update
        }
      } else if (nextStage === currentStage) {
        // Same stage update - allow price/notes/assignee updates
      }
    }

    if (typeof record.agreed_price === "number") updateData.agreed_price = record.agreed_price;
    if (typeof record.notes === "string") updateData.notes = record.notes.trim();
    if (typeof record.assigned_to === "string") updateData.assigned_to = record.assigned_to.trim();

    const { data, error } = await supabase
      .from("sales")
      .update(updateData)
      .eq("id", (await params).id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Sale could not be updated." }, { status: 400 });
    }

    return NextResponse.json({ sale: data as Sale });
  } catch {
    return NextResponse.json({ error: "Sale could not be updated." }, { status: 500 });
  }
}
