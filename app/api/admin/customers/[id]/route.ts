import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  created_at: string;
};

type Visit = {
  id: string;
  customer_id: string;
  scheduled_at: string;
  status: string;
};

type Sale = {
  id: string;
  customer_id: string;
  stage: string;
  agreed_price: number | null;
  project_id?: string;
};

type Followup = {
  id: string;
  customer_id: string;
  title: string;
  due_date: string;
  status: string;
  notes: string | null;
  assigned_to: string | null;
};

type ActivityLog = {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  metadata: string | null;
  created_at: string;
};

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select(`
        full_name,
        email,
        phone,
        notes,
        source_enquiry_id,
        created_at,
        updated_at
      `)
      .eq("id", (await params).id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    // Load linked enquiries
    let enquiries: Enquiry[] = [];
    if (customer.source_enquiry_id) {
      const { data: enq, error: enqError } = await supabase
        .from("enquiries")
        .select("id, name, email, phone, status, created_at")
        .eq("id", customer.source_enquiry_id)
        .single();
      if (!enqError && enq) enquiries = [enq as Enquiry];
    }

    // Load site visits
    let visits: Visit[] = [];
    const { data: visitsData, error: visitsError } = await supabase
      .from("site_visits")
      .select("id, customer_id, scheduled_at, status")
      .eq("customer_id", (await params).id)
      .order("scheduled_at", { ascending: true });
    if (!visitsError) visits = visitsData || [];

    // Load sales
    let sales: Sale[] = [];
    const { data: salesData, error: salesError } = await supabase
      .from("sales")
      .select("id, stage, agreed_price, customer_id")
      .eq("customer_id", (await params).id);
    if (!salesError) sales = salesData || [];

    // Load follow-ups
    let followups: Followup[] = [];
    const { data: followupData, error: followupError } = await supabase
      .from("followups")
      .select("*")
      .eq("customer_id", (await params).id)
      .order("due_date", { ascending: true });
    if (!followupError) followups = followupData || [];

    // Load activity logs for this customer
    let activityLogs: ActivityLog[] = [];
    const { data: activityData, error: activityError } = await supabase
      .from("activity_logs")
      .select("*")
      .or(`target_id.eq.${(await params).id},metadata->>customer_id.eq.${(await params).id}`)
      .order("created_at", { ascending: false })
      .limit(50);
    if (!activityError) activityLogs = activityData || [];

    return NextResponse.json({
      customer,
      enquiries,
      visits,
      sales,
      followups,
      activityLogs,
    });
  } catch {
    return NextResponse.json({ error: "Customer could not be loaded." }, { status: 500 });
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

    const updateData: Record<string, unknown> = {};
    if (typeof record.full_name === "string") updateData.full_name = record.full_name.trim();
    if (typeof record.email === "string") updateData.email = record.email.trim();
    if (typeof record.phone === "string") updateData.phone = record.phone.trim();
    if (typeof record.notes === "string") updateData.notes = record.notes.trim();

    const { data, error } = await supabase.from("customers").update(updateData).eq("id", (await params).id).select().single();

    if (error) {
      return NextResponse.json({ error: "Customer could not be updated." }, { status: 400 });
    }

    return NextResponse.json({ customer: data });
  } catch {
    return NextResponse.json({ error: "Customer could not be updated." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();
    const { error } = await supabase.from("customers").delete().eq("id", (await params).id);

    if (error) {
      return NextResponse.json({ error: "Customer could not be deleted." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Customer could not be deleted." }, { status: 500 });
  }
}
