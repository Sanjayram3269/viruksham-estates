import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
export const getPublishedProjects = unstable_cache(
  async () => {
    const supabase = createPublicClient();
    return supabase
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .order("display_order");
  },
  ["published-projects"],
  { revalidate: 60, tags: ["public-content"] },
);
