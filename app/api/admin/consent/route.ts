import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { getConsentRecords } from "@/lib/consent/service";

const CHANNELS = ["EMAIL", "WHATSAPP"] as const;
const PURPOSES = ["TRANSACTIONAL", "MARKETING"] as const;

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const customerId = request.nextUrl.searchParams.get("customerId");
    const enquiryId = request.nextUrl.searchParams.get("enquiryId");

    const records = await getConsentRecords(customerId || undefined, enquiryId || undefined);
    return NextResponse.json({ records });
  } catch {
    return NextResponse.json({ error: "Could not load consent records." }, { status: 500 });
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
    const action = record.action;

    if (action === "withdraw") {
      const customerId = record.customerId;
      const channel = record.channel;
      const purpose = record.purpose;

      if (typeof customerId !== "string" || !customerId) {
        return NextResponse.json({ error: "Missing customerId." }, { status: 400 });
      }
      if (typeof channel !== "string" || !CHANNELS.includes(channel as (typeof CHANNELS)[number])) {
        return NextResponse.json({ error: "Invalid channel." }, { status: 400 });
      }
      if (typeof purpose !== "string" || !PURPOSES.includes(purpose as (typeof PURPOSES)[number])) {
        return NextResponse.json({ error: "Invalid purpose." }, { status: 400 });
      }

      const supabase = await createClient();

      // Find the active GRANTED consent record for this customer/channel/purpose.
      const { data: active } = await supabase
        .from("consent_records")
        .select("id")
        .eq("customer_id", customerId)
        .eq("channel", channel)
        .eq("purpose", purpose)
        .eq("status", "GRANTED")
        .maybeSingle();

      if (!active) {
        return NextResponse.json({ error: "No GRANTED consent record found." }, { status: 404 });
      }

      // Withdrawal updates the record and writes an audit log in one transaction.
      const { data, error } = await supabase.rpc("withdraw_consent", {
        p_consent_id: active.id,
      });

      if (error) {
        return NextResponse.json({ error: "Failed to withdraw consent." }, { status: 500 });
      }

      const result = (data ?? {}) as { success?: boolean; error?: string };
      if (result.success !== true) {
        return NextResponse.json({ error: "Consent could not be withdrawn." }, { status: 400 });
      }

      return NextResponse.json({ record: { id: active.id, ...result } }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Could not process consent request." }, { status: 500 });
  }
}
