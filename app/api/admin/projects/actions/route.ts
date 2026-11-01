import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { revalidateTag } from "next/cache";
const schema = z.object({
  id: z.string().uuid(),
  action: z.enum(["duplicate", "archive", "restore"]),
});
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
      { error: "Choose a valid project and action." },
      { status: 422 },
    );
  const db = await createClient();
  const { id, action } = parsed.data;
  const result =
    action === "duplicate"
      ? await db.rpc("duplicate_project", { project_id: id })
      : await db
          .from("projects")
          .update({
            archived_at: action === "archive" ? new Date().toISOString() : null,
            is_published: false,
          })
          .eq("id", id)
          .select()
          .single();
  if (result.error)
    return NextResponse.json(
      {
        error:
          "Project action could not be saved. Check the operations migration and database permissions.",
      },
      { status: 400 },
    );
  revalidateTag("public-content", { expire: 0 });
  return NextResponse.json({ project: result.data });
}
