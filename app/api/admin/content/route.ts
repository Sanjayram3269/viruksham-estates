import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  CONTENT_TYPES,
  contentSchemas,
  isContentType,
  toBoolean,
  toStringList,
} from "@/lib/validations/content";

const bodyBase = z.object({
  type: z.enum(CONTENT_TYPES),
  id: z.string().uuid().optional(),
});
const deleteSchema = z.object({
  type: z.enum(CONTENT_TYPES),
  id: z.string().uuid(),
});

function unauthorized() {
  return NextResponse.json(
    { error: "Administrator privileges required." },
    { status: 401 },
  );
}

export async function GET(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin) return unauthorized();
  const type = request.nextUrl.searchParams.get("type");
  if (!isContentType(type))
    return NextResponse.json({ error: "Choose a valid content type." }, { status: 422 });
  const db = await createClient();
  const { data, error } = await db
    .from(type)
    .select("*")
    .order("display_order", { ascending: true });
  return error
    ? NextResponse.json({ error: "Content could not be loaded." }, { status: 503 })
    : NextResponse.json({ items: data ?? [] });
}

export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin) return unauthorized();
  const raw = await request.json().catch(() => null);
  const base = bodyBase.safeParse(raw);
  if (!base.success || typeof raw !== "object" || raw === null)
    return NextResponse.json({ error: "Choose a valid content type." }, { status: 422 });
  const type = base.data.type;
  const parsed = contentSchemas[type].safeParse(raw);
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid content details." },
      { status: 422 },
    );

  const record = raw as Record<string, unknown>;
  const values: Record<string, unknown> = { ...parsed.data };
  delete values.type;
  if ("is_published" in values) values.is_published = toBoolean(record.is_published);
  if (type === "construction_services") {
    values.included_deliverables = toStringList(record.included_deliverables) ?? [];
    values.updated_at = new Date().toISOString();
  }
  if (type !== "team_members" && !("is_published" in values)) {
    // Keep existing publication state when the field is omitted on update.
    delete values.is_published;
  }

  const db = await createClient();
  const id = base.data.id;
  const { data, error } = id
    ? await db.from(type).update(values).eq("id", id).select().single()
    : await db.from(type).insert(values).select().single();

  if (error)
    return NextResponse.json(
      {
        error:
          "Content could not be saved. Check required fields, a unique slug or service entry, and the values.",
      },
      { status: 400 },
    );
  revalidateTag("public-content", { expire: 0 });
  return NextResponse.json({ item: data });
}

export async function DELETE(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin.isAdmin) return unauthorized();
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Choose a valid content item." }, { status: 422 });
  const db = await createClient();
  const { data, error } = await db
    .from(parsed.data.type)
    .delete()
    .eq("id", parsed.data.id)
    .select("id");
  if (error)
    return NextResponse.json({ error: "Content could not be deleted." }, { status: 400 });
  if (!data?.length)
    return NextResponse.json({ error: "Content item was not found." }, { status: 404 });
  revalidateTag("public-content", { expire: 0 });
  return NextResponse.json({ success: true });
}
