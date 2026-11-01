import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";
import { getPublishedProjects } from "@/lib/projects/public";
import { getJournalPosts } from "@/lib/journal/public";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  if (!origin) return [];
  const [{ data: projects }, posts] = await Promise.all([
    getPublishedProjects(),
    getJournalPosts(),
  ]);
  return [
    ...[
      "",
      "/about",
      "/projects",
      "/contact",
      "/journal",
      "/founder-journey",
    ].map((path) => ({ url: origin + path })),
    ...(projects || []).map((p) => ({
      url: `${origin}/projects/${p.slug}`,
      lastModified: p.updated_at,
    })),
    ...posts.map((p) => ({
      url: `${origin}/journal/${p.slug}`,
      lastModified: p.publishedAt,
    })),
  ];
}
