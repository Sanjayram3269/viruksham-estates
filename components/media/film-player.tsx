import type { CompanyFilm } from "@/lib/media/manifest";
import { Clapperboard, Film } from "lucide-react";
import { cn } from "@/lib/utils";

export function FilmPlayer({
  film,
  className,
}: {
  film: CompanyFilm;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.22)]",
        className
      )}
    >
      <div className="overflow-hidden rounded-[1.05rem] bg-black">
        <video
          controls
          playsInline
          preload="metadata"
          aria-label={`${film.title} (${film.duration})`}
          className="aspect-video w-full bg-black object-contain"
        >
          <source src={film.src} type="video/mp4" />
          Your browser does not support the video element. You can open the film directly at{" "}
          {film.src}.
        </video>
      </div>
      <div className="flex items-start justify-between gap-4 px-2 pb-2 pt-5">
        <div>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[var(--champagne)]">
            {film.eyebrow} · {film.duration}
          </p>
          <h3 className="display-serif mt-1 text-2xl text-[var(--cream)]">{film.title}</h3>
          <p className="mt-2 max-w-lg text-xs leading-6 text-white/55">{film.description}</p>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 text-white/60">
          {film.id === "office-film" ? <Clapperboard size={18} /> : <Film size={18} />}
        </span>
      </div>
    </article>
  );
}
