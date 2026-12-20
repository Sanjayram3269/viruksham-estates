import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { getWorkCover, type WorkProject } from "@/lib/media/manifest";
import { cn } from "@/lib/utils";

export function WorkCard({
  work,
  featured = false,
  className,
  tone = "light",
}: {
  work: WorkProject;
  featured?: boolean;
  className?: string;
  tone?: "light" | "dark";
}) {
  const cover = getWorkCover(work);
  return (
    <article
      className={cn(
        "media-card group relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border",
        tone === "light"
          ? "border-[var(--line)] bg-[var(--cream)] text-[var(--charcoal)]"
          : "border-white/10 bg-white/[0.04] text-[var(--cream)]",
        className
      )}
    >
      <Link
        href={`/projects/${work.slug}`}
        className="relative block overflow-hidden"
      >
        <span className="sr-only">
          View {work.title}, {work.location} project profile:{" "}
        </span>
        <div className={cn("relative overflow-hidden", featured ? "aspect-[16/10]" : "aspect-[3/2]")}>
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes={featured ? "(max-width: 768px) 100vw, 66vw" : "(max-width: 768px) 100vw, 33vw"}
            className="media-image object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10140f]/70 via-[#10140f]/5 to-transparent" />
          <span className="absolute left-4 top-4 rounded-full border border-white/25 bg-[#141813]/45 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.17em] text-white backdrop-blur-md sm:left-5 sm:top-5">
            {work.visualLabel}
          </span>
          <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full border border-white/45 bg-[#fbf8f2]/90 text-[var(--charcoal)] shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:bg-[var(--champagne)] sm:bottom-5 sm:right-5">
            <ArrowUpRight size={18} />
          </span>
          <span className="absolute bottom-5 left-5 hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-white/90 sm:block">
            {work.categoryLabel} · {work.location}
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p
          className={cn(
            "flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.17em]",
            tone === "light" ? "text-[var(--muted-stone)]" : "text-white/55"
          )}
        >
          <MapPin size={12} className="text-[var(--bronze)]" />
          {work.location}
        </p>
        <h3
          className={cn(
            "display-serif mt-2 text-3xl leading-tight transition-colors group-hover:text-[var(--bronze)] sm:text-[2rem]",
            tone === "light" ? "text-[var(--charcoal)]" : "text-[var(--cream)]"
          )}
        >
          <Link href={`/projects/${work.slug}`}>{work.title}</Link>
        </h3>
        <p
          className={cn(
            "mt-3 text-sm leading-7",
            featured ? "line-clamp-3" : "line-clamp-2",
            tone === "light" ? "text-[var(--muted-stone)]" : "text-white/60"
          )}
        >
          {work.summary}
        </p>
        <div
          className={cn(
            "mt-6 flex items-center justify-between border-t pt-4 text-[10px] font-semibold uppercase tracking-[0.16em]",
            tone === "light" ? "border-[var(--line)] text-[var(--charcoal)]" : "border-white/10 text-white/75"
          )}
        >
          <span>View project profile</span>
          <ArrowUpRight size={15} className="text-[var(--bronze)]" />
        </div>
      </div>
    </article>
  );
}
