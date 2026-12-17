import { createPublicClient } from "@/lib/supabase/public";
import { unstable_cache } from "next/cache";
import type { JournalPost } from "@/types/journal";
export const getJournalPosts = unstable_cache(
  async (): Promise<JournalPost[]> => {
    const db = createPublicClient();
    const { data, error } = await db
      .from("journal_posts")
      .select("*")
      .eq("is_published", true)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
    if (error) {
      console.error("[journal] Failed to load published posts", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      // Public content must not take down the homepage when Supabase is temporarily unreachable.
      return [];
    }
    return (data || []).map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      content: p.content,
      category: p.category,
      publishedAt: p.published_at,
      author: { name: p.author_name, role: p.author_role },
      coverMedia: p.cover_media_url,
    }));
  },
  ["published-journal"],
  { revalidate: 60, tags: ["public-content"] },
);
