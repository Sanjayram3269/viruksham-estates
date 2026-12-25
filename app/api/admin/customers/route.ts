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
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Customers could not be loaded." }, { status: 500 });
    }

    return NextResponse.json({ customers: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Customers could not be loaded." }, { status: 500 });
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
    if (typeof record.full_name !== "string" || !record.full_name.trim()) {
      return NextResponse.json({ error: "full_name is required." }, { status: 400 });
    }
    if (typeof record.phone !== "string" || !record.phone.trim()) {
      return NextResponse.json({ error: "phone is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("customers")
      .insert({
        full_name: record.full_name.trim(),
        email: typeof record.email === "string" ? record.email.trim() : null,
        phone: record.phone.trim(),
        notes: typeof record.notes === "string" ? record.notes.trim() : null,
        created_by: admin.user?.id,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "Customer could not be created." }, { status: 400 });
    }

    return NextResponse.json({ customer: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Customer could not be created." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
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
    const { error } = await supabase.from("customers").delete().eq("id", record.id.trim());

    if (error) {
      return NextResponse.json({ error: "Customer could not be deleted." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Customer could not be deleted." }, { status: 500 });
  }
}
