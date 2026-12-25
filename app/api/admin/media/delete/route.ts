import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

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
    if (typeof record.path !== "string" || !record.path.trim()) {
      return NextResponse.json({ error: "path is required." }, { status: 400 });
    }

    const supabase = await createClient();
    const { error } = await supabase.storage.from("media").remove([record.path.trim()]);

    if (error) {
      return NextResponse.json({ error: "File could not be deleted." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "File could not be deleted." }, { status: 500 });
  }
}
