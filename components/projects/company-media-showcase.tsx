import { Container } from "@/components/ui/container";
import { WorkExplorer } from "@/components/projects/work-explorer";
import { FilmPlayer } from "@/components/media/film-player";
import { MediaGallery } from "@/components/media/media-gallery";
import {
  companyFilms,
  documentaryPhotos,
  layoutDocuments,
  workProjects,
} from "@/lib/media/manifest";
import { ArrowUpRight, FileImage, Film, Images } from "lucide-react";
import Link from "next/link";

/**
 * Company work archive used on the Projects page.
 * All media comes from the central manifest (public/viruksham-asset).
 */
export function CompanyMediaShowcase() {
  const docItems = layoutDocuments.map((doc) => ({
    id: doc.id,
    src: doc.src,
    width: doc.width,
    height: doc.height,
    title: doc.title,
    meta: `${doc.kindLabel} · ${doc.location}`,
    alt: `${doc.title} ${doc.kindLabel}`,
    note: doc.note,
  }));

  const photoItems = documentaryPhotos.map((photo) => ({
    id: photo.id,
    src: photo.src,
    width: photo.width,
    height: photo.height,
    title: photo.caption,
    meta: "Documentary photograph",
    alt: photo.alt,
    note: "Company-supplied site-launch photograph. The event date, project name and attendees are not stated in the supplied material.",
  }));

  return (
    <div className="bg-[#161b16] text-[var(--cream)]">
      {/* A. Company work portfolio */}
      <section id="work" className="architecture-grid-light relative overflow-hidden py-20 sm:py-28 lg:py-32">
        <Container className="relative">
          <div className="mb-10 flex flex-col justify-between gap-6 md:mb-14 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <p className="editorial-kicker text-[var(--champagne)]">The work, in its own setting</p>
              <h2 className="display-serif type-title mt-5 text-[var(--cream)]">
                Made real. <em className="text-[var(--champagne)]">Seen here.</em>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-white/60">
              Seven company-supplied architectural visualisations, filed under the project
              names and locations given in the supplied assets. Open any work for its full
              profile.
            </p>
          </div>

          <WorkExplorer works={workProjects} />

          <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-[11px] leading-6 text-white/60 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl">
              Visualisations are presented as supplied. They are design visuals, not photographs
              of completed buildings. Completion status, specifications and availability should
              be confirmed with the Viruksham Estates team.
            </p>
            <Link
              href="/contact"
              className="inline-flex shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--champagne)] transition hover:text-white"
            >
              Ask about a project <ArrowUpRight size={14} />
            </Link>
          </div>
        </Container>
      </section>

      {/* B. Documents: brochures and sketches */}
      <section className="border-y border-[var(--line)] bg-[var(--ivory)] py-20 text-[var(--charcoal)] sm:py-28">
        <Container>
          <div className="mb-10 flex flex-col justify-between gap-6 md:mb-12 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <p className="editorial-kicker text-[var(--bronze)]">Plans &amp; reference material</p>
              <h2 className="display-serif type-title mt-5 text-[var(--charcoal)]">
                The detail behind <em className="text-[var(--bronze)]">the place.</em>
              </h2>
            </div>
            <p className="flex max-w-sm items-start gap-3 text-sm leading-7 text-[var(--muted-stone)]">
              <FileImage size={18} className="mt-1.5 shrink-0 text-[var(--bronze)]" />
              Browse the supplied layout brochures and plan. Open any document to preview it
              here, or open the original file.
            </p>
          </div>
          <MediaGallery items={docItems} variant="documents" />
          <p className="mt-6 max-w-3xl text-[11px] leading-6 text-[var(--muted-stone)]">
            Brochures and plans are supplied for reference. Pricing, approvals, offers and
            availability printed on them are not verified here. Confirm current terms with
            the company before relying on them.
          </p>
        </Container>
      </section>

      {/* C. Documentary photographs */}
      <section className="py-20 sm:py-28 lg:py-32">
        <Container>
          <div className="mb-10 flex flex-col justify-between gap-6 md:mb-12 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <p className="editorial-kicker text-[var(--champagne)]">Moments on the ground</p>
              <h2 className="display-serif type-title mt-5 text-[var(--cream)]">
                A story shaped <em className="text-[var(--champagne)]">together.</em>
              </h2>
            </div>
            <p className="flex max-w-sm items-start gap-3 text-sm leading-7 text-white/60">
              <Images size={18} className="mt-1.5 shrink-0 text-[var(--champagne)]" />
              Five documentary photographs from site launches, supplied by the company as
              company moments.
            </p>
          </div>
          <MediaGallery items={photoItems} variant="photos" />
          <p className="mt-6 max-w-3xl text-[11px] leading-6 text-white/60">
            These photographs are company event imagery. They are not tied to a named project,
            event date or attendee identity in the supplied material. Confirm consent for
            identifiable people before wider public use.
          </p>
        </Container>
      </section>

      {/* D. Films */}
      <section className="border-t border-white/10 bg-[#121712] py-20 sm:py-28">
        <Container>
          <div className="mb-10 max-w-3xl">
            <p className="editorial-kicker text-[var(--champagne)]">Moving pictures</p>
            <h2 className="display-serif type-title mt-5 text-[var(--cream)]">
              A little more <em className="text-[var(--champagne)]">in motion.</em>
            </h2>
            <p className="mt-5 flex max-w-xl items-start gap-3 text-sm leading-7 text-white/60">
              <Film size={18} className="mt-1.5 shrink-0 text-[var(--champagne)]" />
              Watch the office film and two short site-launch films. Playback is
              user-controlled and nothing autoplays.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {companyFilms.map((film, index) => (
              <FilmPlayer
                key={film.id}
                film={film}
                className={index === 0 ? "lg:col-span-2 lg:grid lg:grid-cols-[1.35fr_.65fr] lg:items-center lg:gap-6" : ""}
              />
            ))}
          </div>
          <p className="mt-6 max-w-3xl text-[11px] leading-6 text-white/60">
            The office film is presented as company media. The site-launch films are not
            linked to a specific project because the supplied material does not confirm the
            project shown. No poster stills are used where none were supplied.
          </p>
        </Container>
      </section>
    </div>
  );
}
