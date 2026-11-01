import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
const schema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(2).max(200),
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(150),
    excerpt: z.string().trim().min(10).max(600),
    content: z.string().trim().min(20).max(100000),
    category: z.string().trim().min(1).max(80),
    author_name: z.string().trim().min(1).max(100),
    is_published: z.boolean(),
    approved: z.boolean(),
  })
  .refine((v) => !v.is_published || v.approved, {
    message: "Confirm business approval before publishing.",
  });
export async function GET() {
  const admin = await getAdminUser();
  if (!admin.isAdmin)
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 401 },
    );
  const db = await createClient();
  const { data, error } = await db
    .from("journal_posts")
    .select("*")
    .order("created_at", { ascending: false });
  return error
    ? NextResponse.json(
        { error: "Journal could not be loaded." },
        { status: 503 },
      )
    : NextResponse.json({ posts: data });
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
  const { id, approved, ...fields } = parsed.data;
  void approved;
  let published_at: string | null = null;
  if (id) {
    const { data } = await db
      .from("journal_posts")
      .select("published_at")
      .eq("id", id)
      .maybeSingle();
    published_at = data?.published_at || null;
  }
  const payload = {
    ...fields,
    author_id: admin.user!.id,
    published_at: fields.is_published
      ? published_at || new Date().toISOString()
      : null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = id
    ? await db
        .from("journal_posts")
        .update(payload)
        .eq("id", id)
        .select()
        .single()
    : await db.from("journal_posts").insert(payload).select().single();
  if (!error) revalidateTag("public-content", { expire: 0 });
  return error
    ? NextResponse.json(
        {
          error:
            "Article could not be saved. Check required fields and a unique slug.",
        },
        { status: 400 },
      )
    : NextResponse.json({ post: data });
}
