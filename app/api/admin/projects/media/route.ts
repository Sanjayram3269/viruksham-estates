import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
const schema = z.object({
  project_id: z.string().uuid(),
  media_type: z.enum(["cover", "gallery", "masterplan", "walkthrough"]),
  url: z
    .string()
    .url()
    .refine((v) => v.startsWith("https://"), "Use an approved HTTPS asset URL"),
  caption: z.string().max(500),
  display_order: z.number().int().min(0).max(10000),
});
export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin)
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 401 },
    );
  const id = z
    .string()
    .uuid()
    .safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success)
    return NextResponse.json({ error: "Invalid project." }, { status: 422 });
  const db = await createClient();
  const { data, error } = await db
    .from("project_media")
    .select("*")
    .eq("project_id", id.data)
    .order("display_order");
  return error
    ? NextResponse.json(
        { error: "Media could not be loaded." },
        { status: 503 },
      )
    : NextResponse.json({ media: data });
}
export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin)
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message },
      { status: 422 },
    );
  const db = await createClient();
  const { error } = await db.from("project_media").insert(parsed.data);
  return error
    ? NextResponse.json(
        { error: "Media slot could not be saved." },
        { status: 400 },
      )
    : NextResponse.json({ success: true });
}
