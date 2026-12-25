import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { enquirySchema } from "@/lib/validations/enquiry";
import { consumeEnquiryLimit } from "@/lib/enquiries/rate-limit";
import { createHash } from "node:crypto";

function isSameOrigin(request: NextRequest, origin: string) {
  if (origin === request.nextUrl.origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const hosts = new Set<string>();
    const host = request.headers.get("host");
    if (host) hosts.add(host.toLowerCase());
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    if (forwardedHost) hosts.add(forwardedHost.toLowerCase());
    return hosts.has(parsed.host.toLowerCase());
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && !isSameOrigin(request, origin)) return NextResponse.json({ error: "Submit the form from this website." }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 16_384) return NextResponse.json({ error: "Enquiry is too large." }, { status: 413 });
  const identity = createHash("sha256").update(request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local").digest("hex");
  if (!consumeEnquiryLimit(identity)) return NextResponse.json({ error: "Too many enquiries. Please try again in 15 minutes." }, { status: 429, headers: { "Retry-After": "900" } });
  let body: unknown;
  try {
    const text = await request.text();
    if (Buffer.byteLength(text, "utf8") > 16_384) return NextResponse.json({ error: "Enquiry is too large." }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({
      error: "Please check the enquiry details and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    }, { status: 422 });
  }

  const values = parsed.data;
  if (values.website) return NextResponse.json({ error: "Please leave the website field empty." }, { status: 422 });

  try {
    const publicClient = await createClient();
    let projectId: string | null = null;
    if (values.projectSlug) {
      const { data: project } = await publicClient.from("projects").select("id").eq("slug", values.projectSlug).eq("is_published", true).maybeSingle();
      if (!project) return NextResponse.json({ error: "Please select a currently published project." }, { status: 422 });
      projectId = project.id;
    }

    const enquiryRow = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      message: values.message.trim(),
      project_slug: values.projectSlug?.trim() || null,
      project_id: projectId,
      enquiry_type: values.enquiryType,
      preferred_contact: values.preferredContact,
      consent: values.consent,
    };

    if (!isAdminConfigured()) {
      // Without the service-role key we can still accept the enquiry through RLS,
      // but we cannot read the inserted id to link a consent record.
      const { error } = await publicClient.from("enquiries").insert(enquiryRow);
      if (error) {
        return NextResponse.json({
          error: "Your enquiry could not be submitted right now. Please try again or contact our team.",
        }, { status: 500 });
      }
      return NextResponse.json({ success: true, message: "Thank you. Your enquiry has been received." }, { status: 201 });
    }

    // Insert with the server-side service client so the enquiry id can be read
    // to record the linked consent row. Database triggers still validate input,
    // rate limits and archived-project rules.
    const db = createAdminClient();

    const { data: inserted, error } = await db.from("enquiries").insert(enquiryRow).select("id").single();

    if (error || !inserted) {
      return NextResponse.json({
        error: "Your enquiry could not be submitted right now. Please try again or contact our team.",
      }, { status: 500 });
    }

    // Consent recorded on submission is TRANSACTIONAL for the preferred channel.
    // Marketing consent is never inferred from an enquiry form submission.
    const consentChannel = values.preferredContact === "WHATSAPP" ? "WHATSAPP" : "EMAIL";
    const { error: consentError } = await db.from("consent_records").insert({
      customer_id: null,
      enquiry_id: inserted.id,
      channel: consentChannel,
      purpose: "TRANSACTIONAL",
      status: "GRANTED",
      source: "enquiry_form",
      wording_version: "v1.0",
    });
    if (consentError) {
      console.error("[enquiries] Consent record could not be stored:", consentError.message);
    }

    return NextResponse.json({ success: true, message: "Thank you. Your enquiry has been received." }, { status: 201 });
  } catch {
    return NextResponse.json({
      error: "Your enquiry could not be submitted right now. Please try again or contact our team.",
    }, { status: 500 });
  }
}
