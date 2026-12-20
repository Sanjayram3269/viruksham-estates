import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectProfile, type ProjectProfileModel } from "@/components/projects/project-profile";
import { ProjectCard } from "@/components/projects/project-card";
import { WorkCard } from "@/components/projects/work-card";
import { getWorkCover, getWorkProject, workProjects } from "@/lib/media/manifest";
import type { Project } from "@/types/project";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

const statusLabels: Record<string, string> = {
  LIVE: "Now welcoming enquiries",
  ONGOING: "In progress",
  COMPLETED: "Completed development",
  UPCOMING: "Coming soon",
  SOLD_OUT: "Fully allocated",
};

function validUrl(value: unknown): value is string {
  return typeof value === "string" && /^(https:\/\/|\/[^/])/.test(value);
}

export async function generateMetadata({ params }: ProjectDetailPageProps) {
  const { slug } = await params;
  const work = getWorkProject(slug);
  try {
    const db = await createClient();
    const { data } = await db
      .from("projects")
      .select("title,description")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (data) {
      return pageMetadata(`${data.title} | Viruksham Estates`, data.description.slice(0, 160), `/projects/${slug}`);
    }
  } catch {
    // If the database is not reachable, a company work profile may still match.
  }
  if (work) {
    const cover = getWorkCover(work);
    return pageMetadata(`${work.title}, ${work.location} | Viruksham Estates`, cover.alt.slice(0, 160), `/projects/${slug}`);
  }
  return { title: "Project not found", robots: { index: false } };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { slug } = await params;
  const work = getWorkProject(slug);

  let project: (Project & { is_published?: boolean; model_url?: string | null }) | null = null;
  let media: { id: string; url: string; media_type: string; caption: string | null }[] = [];
  let related: (Project & { is_published?: boolean })[] = [];
  let publishedOptions: { slug: string; title: string }[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("projects")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (data) {
      project = data;
      const [mediaResult, relatedResult, optionsResult] = await Promise.all([
        supabase.from("project_media").select("*").eq("project_id", data.id).order("display_order"),
        supabase.from("projects").select("*").eq("is_published", true).neq("id", data.id).order("display_order").limit(3),
        supabase.from("projects").select("slug,title").eq("is_published", true).order("display_order"),
      ]);
      media = mediaResult.data ?? [];
      related = relatedResult.data ?? [];
      publishedOptions = optionsResult.data ?? [];
    }
  } catch {
    // Database unavailable: fall through to the company work profile if one matches.
  }

  if (!project && !work) notFound();

  // ---------- Company-supplied work profile (manifest-backed) ----------
  if (!project && work) {
    const cover = getWorkCover(work);
    const otherWorks = workProjects.filter((item) => item.slug !== work.slug).slice(0, 3);
    const model: ProjectProfileModel = {
      title: work.title,
      categoryLabel: work.categoryLabel,
      statusLabel: "Company archive",
      location: work.location,
      description: work.summary,
      highlights: [],
      amenities: [],
      pricingLabel: "Current details",
      pricing: "Enquire with the team",
      availability: "Status, specifications and availability are not stated in the supplied material.",
      cover: {
        src: cover.src,
        label: `${work.title} · architectural visualisation`,
        alt: cover.alt,
        caption: work.visualLabel,
      },
      gallery: [],
      documents: [],
      films: [],
      projectOptions: [],
      interestLabel: `${work.title}, ${work.location}`,
      mapsQuery: `${work.location}, Tamil Nadu, India`,
      sourceNote: work.statusNote,
      related: otherWorks.length > 0 ? (
        <div className="mt-16">
          <p className="editorial-kicker text-[var(--bronze)]">More from the archive</p>
          <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">Continue exploring.</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {otherWorks.map((item) => (
              <WorkCard key={item.id} work={item} />
            ))}
          </div>
        </div>
      ) : undefined,
    };
    return <ProjectProfile model={model} />;
  }

  // ---------- Published database project ----------
  const dbProject = project as Project & { is_published?: boolean; model_url?: string | null };
  const highlights = Array.isArray(dbProject.highlights)
    ? dbProject.highlights.filter((item: unknown): item is string => typeof item === "string")
    : [];
  const amenities = Array.isArray(dbProject.amenities)
    ? dbProject.amenities.filter((item: unknown): item is string => typeof item === "string")
    : [];

  const coverRecord = media.find((item) => item.media_type === "cover" && validUrl(item.url));
  const imageRecords = media.filter(
    (item) => ["cover", "gallery"].includes(item.media_type) && validUrl(item.url)
  );
  const gallery = imageRecords.map((item, index) => ({
    id: item.id,
    src: item.url,
    width: 1600,
    height: 1000,
    title: item.caption || `${dbProject.title} · view ${index + 1}`,
    meta: "Gallery image",
    alt: item.caption || `${dbProject.title} gallery image ${index + 1}`,
  }));
  const documents = media
    .filter((item) => ["masterplan", "walkthrough"].includes(item.media_type) && validUrl(item.url))
    .map((item) => ({
      id: item.id,
      label: item.caption || (item.media_type === "masterplan" ? "Masterplan" : "Walkthrough"),
      url: item.url,
    }));

  const model: ProjectProfileModel = {
    title: dbProject.title,
    subtitle: dbProject.subtitle,
    categoryLabel: dbProject.category.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()),
    statusLabel: "catalogOnly" in dbProject && (dbProject as { catalogOnly?: boolean }).catalogOnly
      ? "Contact us for current details"
      : statusLabels[dbProject.status] ?? dbProject.status.replaceAll("_", " "),
    location: dbProject.location,
    description:
      dbProject.description ||
      "Project details are being prepared. Send an enquiry and our team can share the latest information.",
    overview: dbProject.overview,
    highlights,
    amenities,
    pricingLabel: "Availability & pricing",
    pricing: dbProject.pricing,
    availability: dbProject.availability,
    cover: {
      src: coverRecord?.url,
      label: `${dbProject.title} · approved image to be added`,
      alt: coverRecord?.caption || `${dbProject.title}, ${dbProject.location}`,
      caption: coverRecord ? "Approved project image" : "Image to be added",
    },
    gallery,
    showGalleryPlaceholder: gallery.length === 0,
    documents,
    films: [],
    projectOptions: publishedOptions.length > 0 ? publishedOptions : [{ slug: dbProject.slug, title: dbProject.title }],
    defaultProjectSlug: dbProject.slug,
    mapsQuery: dbProject.coordinates?.lat && dbProject.coordinates?.lng
      ? `${dbProject.coordinates.lat},${dbProject.coordinates.lng}`
      : dbProject.location,
    modelUrl: dbProject.model_url ?? null,
    related: related.length > 0 ? (
      <div className="mt-16">
        <p className="editorial-kicker text-[var(--bronze)]">Keep exploring</p>
        <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">Find another place that feels right.</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {related.map((item) => (
            <ProjectCard key={item.id} project={item} />
          ))}
        </div>
      </div>
    ) : undefined,
  };

  return <ProjectProfile model={model} />;
}
