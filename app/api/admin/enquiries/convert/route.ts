import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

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
    if (typeof record.enquiry_id !== "string" || !record.enquiry_id.trim()) {
      return NextResponse.json({ error: "enquiry_id is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const enquiryId = record.enquiry_id.trim();

    // Load enquiry
    const { data: enquiry, error: enquiryError } = await supabase
      .from("enquiries")
      .select("id, name, email, phone, status, project_slug, project_id")
      .eq("id", enquiryId)
      .single();

    if (enquiryError || !enquiry) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    // Check for existing customer by phone (safe dedup)
    const { data: existingCustomer } = await supabase
      .from("customers")
      .select("id, full_name, phone, email")
      .eq("phone", enquiry.phone)
      .maybeSingle();

    if (existingCustomer) {
      // Link enquiry to existing customer if not already linked
      if (!enquiry.status || enquiry.status !== "CONVERTED") {
        await supabase
          .from("enquiries")
          .update({ status: "CONVERTED" })
          .eq("id", enquiryId);
      }

      return NextResponse.json({
        customer: existingCustomer,
        converted: false,
        reason: "Customer already exists with this phone number.",
      });
    }

    // Create new customer from enquiry
    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .insert({
        full_name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone,
        notes: `Converted from enquiry ${enquiryId}`,
        source_enquiry_id: enquiryId,
        created_by: admin.user?.id,
      })
      .select()
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Customer could not be created." }, { status: 400 });
    }

    // Update enquiry status to CONVERTED
    await supabase
      .from("enquiries")
      .update({ status: "CONVERTED" })
      .eq("id", enquiryId);

    return NextResponse.json({
      customer,
      converted: true,
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Conversion failed." }, { status: 500 });
  }
}
