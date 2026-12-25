import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const consentId =
      typeof body === "object" && body !== null && "consentId" in body
        ? (body as { consentId?: unknown }).consentId
        : undefined;

    if (!consentId || typeof consentId !== "string") {
      return NextResponse.json({ error: "Missing consentId" }, { status: 400 });
    }

    if (!UUID_REGEX.test(consentId)) {
      return NextResponse.json({ error: "Invalid consentId format" }, { status: 400 });
    }

    // Call with the user's authenticated client so auth.uid() identifies the caller.
    // withdraw_consent() derives ownership from the session (never client input).
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { data, error } = await supabase.rpc("withdraw_consent", {
      p_consent_id: consentId,
    });

    if (error) {
      return NextResponse.json({ error: "Failed to withdraw consent." }, { status: 500 });
    }

    const result = (data ?? {}) as { success?: boolean; error?: string };

    if (result.success !== true) {
      const reason = result.error || "Consent could not be withdrawn.";
      if (reason.toLowerCase().includes("not found")) {
        return NextResponse.json({ error: "Consent record not found." }, { status: 404 });
      }
      if (reason.toLowerCase().includes("authentication required")) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
      }
      if (reason.toLowerCase().includes("not authorized")) {
        return NextResponse.json({ error: "Not authorized to withdraw this consent record." }, { status: 403 });
      }
      if (reason.toLowerCase().includes("not in granted status")) {
        return NextResponse.json({ error: "Consent is not in GRANTED status." }, { status: 409 });
      }
      return NextResponse.json({ error: "Consent could not be withdrawn." }, { status: 400 });
    }

    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to withdraw consent." }, { status: 500 });
  }
}
