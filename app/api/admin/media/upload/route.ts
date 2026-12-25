import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
];

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const altText = formData.get("alt_text") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: `File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)} MB limit.` }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "File type not allowed. Supported: JPEG, PNG, WebP, GIF, MP4, WebM, PDF." }, { status: 400 });
    }

    const supabase = await createClient();
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const filePath = `admin-uploads/${fileName}`;

    const { data, error } = await supabase.storage
      .from("media")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      return NextResponse.json({ error: "Upload failed: " + error.message }, { status: 400 });
    }

    const { data: urlData } = supabase.storage.from("media").getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      asset: {
        id: data.path,
        name: file.name,
        url: urlData.publicUrl,
        type: file.type,
        size: file.size,
        alt_text: altText || "",
        created_at: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.storage.from("media").list("admin-uploads", {
      limit: 100,
      offset: 0,
      sortBy: { column: "created_at", order: "desc" },
    });

    if (error) {
      return NextResponse.json({ error: "Could not list files." }, { status: 400 });
    }

    const assets = (data || []).map((file) => {
      const { data: urlData } = supabase.storage.from("media").getPublicUrl(`admin-uploads/${file.name}`);
      return {
        id: file.id,
        name: file.name,
        url: urlData.publicUrl,
        type: file.metadata?.mimetype || "application/octet-stream",
        size: file.metadata?.size || 0,
        alt_text: "",
        created_at: file.created_at,
      };
    });

    return NextResponse.json({ assets });
  } catch {
    return NextResponse.json({ error: "Could not list files." }, { status: 500 });
  }
}
