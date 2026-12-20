import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Film } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { FilmPlayer } from "@/components/media/film-player";
import { MediaGallery } from "@/components/media/media-gallery";
import { companyFilms, documentaryPhotos } from "@/lib/media/manifest";

export function CompanyInMotion() {
  const officeFilm = companyFilms.find((film) => film.id === "office-film")!;
  const photos = documentaryPhotos.slice(0, 4).map((photo) => ({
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
    <Section className="relative overflow-hidden bg-[#141813] text-[var(--cream)]">
      <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <Container className="relative">
        <div className="mb-10 flex flex-col justify-between gap-6 md:mb-14 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="editorial-kicker text-[var(--champagne)]">The company, on the ground</p>
            <h2 className="display-serif type-title mt-5 text-[var(--cream)]">
              Beyond the drawings, <em className="text-[var(--champagne)]">a living story.</em>
            </h2>
          </div>
          <p className="flex max-w-sm items-start gap-3 text-sm leading-7 text-white/60">
            <Film size={18} className="mt-1.5 shrink-0 text-[var(--champagne)]" />
            Look inside the office and into moments from site launches, as supplied by
            the company.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr] lg:items-stretch">
          <FilmPlayer film={officeFilm} className="lg:flex lg:flex-col" />
          <div className="flex flex-col justify-between gap-6 rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-7 sm:p-9">
            <div>
              <p className="editorial-kicker text-[var(--champagne)]">In the field</p>
              <h3 className="display-serif mt-5 text-3xl leading-tight text-[var(--cream)] sm:text-4xl">
                Moments from the ground, held as company documentary.
              </h3>
              <p className="mt-4 text-sm leading-7 text-white/60">
                These photographs record site-launch gatherings and moments. They are
                presented as company imagery, without inferring project names, dates or
                attendees.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {photos.slice(0, 2).map((photo) => (
                <div key={photo.id} className="relative aspect-[4/3] overflow-hidden rounded-xl">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 1024px) 50vw, 20vw"
                    className="object-cover transition duration-700 hover:scale-105"
                  />
                </div>
              ))}
            </div>
            <Link
              href="/projects#work"
              className="inline-flex w-fit items-center gap-2 border-b border-[var(--champagne)] pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--champagne)] transition hover:text-white"
            >
              See the full work archive <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <MediaGallery items={photos} variant="photos" />
        </div>
        <p className="mt-5 text-[11px] leading-6 text-white/60">
          Photographs and films are supplied as company media. Confirm consent for
          identifiable people before wider public use.
        </p>
      </Container>
    </Section>
  );
}
