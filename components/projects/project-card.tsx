import React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Project } from "@/types/project";
import { ProjectMedia } from "./project-media";
import { cn } from "@/lib/utils";

interface ProjectCardProps {
  project: Project;
  className?: string;
  index?: number;
  featured?: boolean;
}

const statusLabels: Record<string, string> = {
  LIVE: "Now welcoming",
  ONGOING: "In progress",
  COMPLETED: "Completed",
  UPCOMING: "Coming soon",
  SOLD_OUT: "Fully allocated",
};

export function ProjectCard({ project, className, index = 0, featured = false }: ProjectCardProps) {
  const category = project.category?.toLowerCase().replaceAll("_", " ") ?? "development";
  const status = project.catalogOnly
    ? "Contact for status"
    : statusLabels[project.status] ?? project.status?.replaceAll("_", " ") ?? "Portfolio";
  const cover = project.media?.cover;

  return (
    <article
      className={cn(
        "media-card group relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-[var(--line)] bg-[var(--cream)]",
        featured ? "lg:col-span-2" : "",
        className
      )}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <Link
        href={`/projects/${project.slug}`}
        className="relative block overflow-hidden"
      >
        <span className="sr-only">
          Explore {project.title}, {project.location}:{" "}
        </span>
        <div className={cn("relative overflow-hidden", featured ? "aspect-[16/9]" : "aspect-[4/3]")}>
          <ProjectMedia
            type="cover"
            label={`${project.title} · approved image to be added`}
            alt={`${project.title}, ${project.location}`}
            src={cover}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10140f]/60 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2 sm:left-5 sm:top-5">
            <span className="rounded-full border border-white/35 bg-[#141813]/45 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md">
              {category}
            </span>
            <span className="rounded-full border border-white/25 bg-[#fbf8f2]/90 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--charcoal)] backdrop-blur-md">
              {status}
            </span>
          </div>
          <span className="project-card-arrow absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full border border-white/60 bg-[#fbf8f2]/90 text-[var(--charcoal)] shadow-lg sm:bottom-5 sm:right-5">
            <ArrowUpRight size={18} />
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-[var(--muted-stone)]">
          <MapPin size={12} className="text-[var(--bronze)]" />
          <span>{project.location || "Location details coming soon"}</span>
        </p>
        <h3 className="display-serif mt-2 text-[1.8rem] leading-tight text-[var(--charcoal)] transition-colors group-hover:text-[var(--bronze)] sm:text-[2rem]">
          <Link href={`/projects/${project.slug}`}>{project.title}</Link>
        </h3>
        {project.subtitle && (
          <p className="mt-1.5 text-sm font-medium text-[var(--bronze)]">{project.subtitle}</p>
        )}
        <p className="mt-3 line-clamp-3 text-sm leading-7 text-[var(--muted-stone)]">
          {project.description}
        </p>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[var(--line)] pt-5">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--muted-stone)]">
              Availability
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--charcoal)]">
              {project.availability || (project.status === "UPCOMING" ? "Enquire for updates" : "Enquire for details")}
            </p>
          </div>
          <Link
            href={`/projects/${project.slug}#enquire`}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--charcoal)] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--cream)] transition hover:bg-[var(--bronze)]"
          >
            Enquire <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
