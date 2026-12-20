import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { FilmPlayer } from "@/components/media/film-player";
import { founder, mapUrl, officeAddress } from "@/lib/company";
import { companyFilms, getAsset } from "@/lib/media/manifest";

export function LeadershipPreview() {
  const officeFilm = companyFilms.find((film) => film.id === "office-film")!;
  const photo = getAsset("launch-photo-2");

  return (
    <Section className="relative overflow-hidden bg-[#141813] text-[var(--cream)]">
      <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <Container className="relative">
        <div className="mb-10 max-w-3xl sm:mb-14">
          <p className="editorial-kicker text-[var(--champagne)]">People &amp; place</p>
          <h2 className="display-serif type-title mt-5 text-[var(--cream)]">
            A founder-led story, <em className="text-[var(--champagne)]">rooted in one office.</em>
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <div className="flex flex-col justify-between gap-8 rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-7 sm:p-9">
            <div>
              <p className="editorial-kicker text-[var(--champagne)]">Founder</p>
              <h3 className="display-serif mt-6 text-4xl leading-tight text-[var(--cream)] sm:text-5xl">
                {founder.name}
              </h3>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                {founder.role}
              </p>
              <p className="mt-6 max-w-md text-sm leading-7 text-white/65">
                The founder’s roadmap records a professional journey from 1994
                through real estate, construction, legal work and further chapters.
                No approved biographical profile or portrait has been supplied for
                this section yet.
              </p>
              <Link
                href="/founder-journey"
                className="mt-7 inline-flex items-center gap-2 border-b border-[var(--champagne)] pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--champagne)] transition hover:text-white"
              >
                Explore the founder’s journey <ArrowUpRight size={15} />
              </Link>
            </div>

            <figure className="overflow-hidden rounded-[1.1rem] border border-white/10">
              <div className="relative aspect-[16/10]">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c130e]/70 via-transparent to-transparent" />
                <figcaption className="absolute bottom-3 left-4 right-4 text-[9.5px] font-medium uppercase tracking-[0.16em] text-white/85">
                  Company documentary photograph · Site launch gathering
                </figcaption>
              </div>
            </figure>
          </div>

          <div className="flex flex-col gap-6">
            <FilmPlayer film={officeFilm} />
            <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-7 sm:p-8">
              <p className="editorial-kicker text-[var(--champagne)]">Visit the office</p>
              <p className="mt-5 flex items-start gap-3 text-sm leading-7 text-white/75">
                <MapPin size={17} className="mt-1 shrink-0 text-[var(--champagne)]" />
                {officeAddress}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-5">
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--champagne)] underline underline-offset-4 hover:text-white"
                >
                  Get directions <ArrowUpRight size={14} />
                </a>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/75 transition hover:text-[var(--champagne)]"
                >
                  Send an enquiry <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-8 max-w-3xl text-[11px] leading-6 text-white/60">
          Only verified company information is presented here. Team profiles will be
          added when approved names, roles, biographies and portraits are supplied.
        </p>
      </Container>
    </Section>
  );
}
