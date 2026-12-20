import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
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
    const supabase = await createClient();
    let projectId: string | null = null;
    if (values.projectSlug) {
      const { data: project } = await supabase.from("projects").select("id").eq("slug", values.projectSlug).eq("is_published", true).maybeSingle();
      if (!project) return NextResponse.json({ error: "Please select a currently published project." }, { status: 422 });
      projectId = project.id;
    }
    const { error } = await supabase.from("enquiries").insert({
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      message: values.message.trim(),
      project_slug: values.projectSlug?.trim() || null,
      project_id: projectId,
      enquiry_type: values.enquiryType,
      preferred_contact: values.preferredContact,
      consent: values.consent,
    });

    if (error) {
      return NextResponse.json({
        error: "Your enquiry could not be submitted right now. Please try again or contact our team.",
      }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Thank you. Your enquiry has been received." }, { status: 201 });
  } catch {
    return NextResponse.json({
      error: "Your enquiry could not be submitted right now. Please try again or contact our team.",
    }, { status: 500 });
  }
}
