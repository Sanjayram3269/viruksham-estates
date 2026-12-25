import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const phone = request.nextUrl.searchParams.get("phone");
    const email = request.nextUrl.searchParams.get("email");
    const name = request.nextUrl.searchParams.get("name");

    const supabase = await createClient();
    const suggestions: Array<{
      id: string;
      full_name: string;
      email: string | null;
      phone: string | null;
      match_reason: string;
    }> = [];

    // Search by phone (strongest signal)
    if (phone) {
      const { data } = await supabase
        .from("customers")
        .select("id, full_name, email, phone")
        .eq("phone", phone.trim())
        .limit(5);

      if (data) {
        suggestions.push(...data.map((c) => ({
          ...c,
          match_reason: "Exact phone match",
        })));
      }
    }

    // Search by email
    if (email && email.trim() !== "") {
      const { data } = await supabase
        .from("customers")
        .select("id, full_name, email, phone")
        .ilike("email", `%${email.trim()}%`)
        .limit(5);

      if (data) {
        const existingIds = new Set(suggestions.map((s) => s.id));
        suggestions.push(
          ...data
            .filter((c) => !existingIds.has(c.id))
            .map((c) => ({
              ...c,
              match_reason: "Email match",
            }))
        );
      }
    }

    // Search by name (weaker signal)
    if (name && name.trim().length >= 3) {
      const { data } = await supabase
        .from("customers")
        .select("id, full_name, email, phone")
        .ilike("full_name", `%${name.trim()}%`)
        .limit(5);

      if (data) {
        const existingIds = new Set(suggestions.map((s) => s.id));
        suggestions.push(
          ...data
            .filter((c) => !existingIds.has(c.id))
            .map((c) => ({
              ...c,
              match_reason: "Name similarity",
            }))
        );
      }
    }

    // Only return suggestions if we have strong signals
    const strongMatches = suggestions.filter((s) => s.match_reason === "Exact phone match");

    return NextResponse.json({
      suggestions: strongMatches.length > 0 ? strongMatches : suggestions.slice(0, 5),
      hasStrongMatch: strongMatches.length > 0,
    });
  } catch {
    return NextResponse.json({ error: "Could not load suggestions." }, { status: 500 });
  }
}
