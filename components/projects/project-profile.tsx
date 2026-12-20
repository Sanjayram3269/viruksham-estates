import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  FileImage,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { ProjectMedia } from "@/components/projects/project-media";
import { MediaGallery, type GalleryItem } from "@/components/media/media-gallery";
import { FilmPlayer } from "@/components/media/film-player";
import { ArchitecturalShowcase } from "@/components/experience/architectural-showcase";
import type { CompanyFilm } from "@/lib/media/manifest";

export interface ProjectProfileModel {
  title: string;
  subtitle?: string | null;
  categoryLabel: string;
  statusLabel: string;
  location: string;
  description: string;
  overview?: string | null;
  highlights: string[];
  amenities: string[];
  pricingLabel: string;
  pricing?: string | null;
  availability?: string | null;
  /** Cover image: a local manifest asset or an approved database URL. */
  cover?: {
    src?: string;
    label: string;
    alt: string;
    caption: string;
  } | null;
  gallery: GalleryItem[];
  /** Show the premium placeholder when a database project has no approved gallery media. */
  showGalleryPlaceholder?: boolean;
  documents: { id: string; label: string; url: string }[];
  films: CompanyFilm[];
  projectOptions: { slug: string; title: string }[];
  defaultProjectSlug?: string;
  interestLabel?: string;
  mapsQuery: string;
  modelUrl?: string | null;
  sourceNote?: string;
  related?: ReactNode;
}

export function ProjectProfile({ model }: { model: ProjectProfileModel }) {
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(model.mapsQuery)}`;
  const hasCoverImage = Boolean(model.cover && /^(https:\/\/|\/[^/])/.test(model.cover.src ?? ""));

  return (
    <div className="min-h-screen bg-[var(--ivory)]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#14261d] text-[var(--cream)]">
        <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-32 -top-40 h-[480px] w-[480px] rounded-full border border-[var(--champagne)]/12" aria-hidden="true" />
        <Container className="relative pb-14 pt-8 sm:pb-16 sm:pt-10">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/65 transition hover:text-white"
          >
            <ArrowLeft size={14} /> Back to the portfolio
          </Link>
          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_.62fr] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="editorial-kicker no-rule text-[var(--champagne)]">{model.categoryLabel}</span>
                <span className="h-1 w-1 rounded-full bg-white/30" aria-hidden="true" />
                <span className="rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/85">
                  {model.statusLabel}
                </span>
              </div>
              <h1 className="display-serif mt-5 max-w-4xl text-[clamp(2.75rem,5.6vw,5.5rem)] leading-[0.95] text-[var(--cream)]">
                {model.title}
              </h1>
              {model.subtitle && (
                <p className="mt-4 max-w-2xl text-base text-white/65 sm:text-lg">{model.subtitle}</p>
              )}
              <p className="mt-5 flex items-center gap-2 text-sm text-white/70">
                <MapPin size={15} className="text-[var(--champagne)]" />
                {model.location}
              </p>
            </div>
            <div className="border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--champagne)]">
                {model.pricingLabel}
              </p>
              <p className="display-serif mt-2 text-2xl text-[var(--cream)] sm:text-3xl">
                {model.pricing || "Enquire with the team"}
              </p>
              <p className="mt-2 text-xs leading-5 text-white/55">
                {model.availability || "Contact the team for the latest confirmed details."}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Cover visual */}
      <section className="mx-auto max-w-[1400px] px-5 pt-5 sm:px-8 lg:px-12 lg:pt-8">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--sand)] shadow-[0_26px_70px_rgba(24,26,22,0.12)] sm:aspect-[16/9] lg:aspect-[2/1]">
          <ProjectMedia
            type="cover"
            src={model.cover?.src}
            label={model.cover?.label ?? `${model.title} · approved image to be added`}
            alt={model.cover?.alt ?? model.title}
            className="h-full w-full"
          />
          <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-[#141813]/55 px-3.5 py-2 text-[9px] font-semibold uppercase tracking-[0.17em] text-white backdrop-blur-md sm:left-6 sm:top-6">
            {hasCoverImage ? (model.cover?.caption ?? "Company-supplied image") : "Image to be added"}
          </span>
        </div>
      </section>

      {/* Content + enquiry */}
      <section className="py-16 sm:py-20 lg:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
            <div className="space-y-12">
              <section>
                <p className="editorial-kicker text-[var(--bronze)]">Project overview</p>
                <h2 className="display-serif mt-4 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">
                  A closer look at {model.title}.
                </h2>
                <p className="mt-5 max-w-3xl whitespace-pre-line text-[15px] leading-8 text-[var(--muted-stone)] sm:text-base">
                  {model.description}
                </p>
                {model.overview && (
                  <p className="mt-4 max-w-3xl whitespace-pre-line text-[15px] leading-8 text-[var(--muted-stone)] sm:text-base">
                    {model.overview}
                  </p>
                )}
                {model.sourceNote && (
                  <p className="mt-6 max-w-2xl border-l border-[var(--bronze)]/50 pl-4 text-xs leading-6 text-[var(--muted-stone)]">
                    {model.sourceNote}
                  </p>
                )}
              </section>

              {model.highlights.length > 0 && (
                <section className="border-t border-[var(--line)] pt-9">
                  <p className="editorial-kicker text-[var(--bronze)]">What sets it apart</p>
                  <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">Project highlights</h2>
                  <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
                    {model.highlights.map((highlight, index) => (
                      <li key={`${highlight}-${index}`} className="flex items-start gap-3 border-b border-[var(--line)] pb-4">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--bronze)]/40 text-[var(--bronze)]">
                          <Check size={12} />
                        </span>
                        <span className="text-sm leading-6 text-[var(--charcoal)]">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {(model.gallery.length > 0 || model.showGalleryPlaceholder) && (
                <section className="border-t border-[var(--line)] pt-9">
                  <p className="editorial-kicker text-[var(--bronze)]">Gallery</p>
                  <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">
                    {model.gallery.length > 0 ? "The details, in context." : "Imagery for this project."}
                  </h2>
                  {model.gallery.length > 0 ? (
                    <>
                      <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--muted-stone)]">
                        Open any image to inspect it at full size.
                      </p>
                      <MediaGallery items={model.gallery} variant="photos" className="mt-6" />
                    </>
                  ) : (
                    <div className="mt-6">
                      <ProjectMedia
                        type="gallery"
                        label={`${model.title} · approved gallery photography to be added`}
                        className="aspect-[16/10] overflow-hidden rounded-[1.3rem] border border-[var(--line)]"
                      />
                      <p className="mt-4 max-w-2xl text-xs leading-6 text-[var(--muted-stone)]">
                        No approved photographs, plans or renders have been supplied for this
                        listing yet. Approved media can be added in the admin project media
                        editor. The placeholder above shows where the imagery will appear.
                      </p>
                    </div>
                  )}
                </section>
              )}

              {(model.documents.length > 0 || model.films.length > 0) && (
                <section className="border-t border-[var(--line)] pt-9">
                  <p className="editorial-kicker text-[var(--bronze)]">Documents &amp; film</p>
                  <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">Reference material.</h2>
                  {model.documents.length > 0 && (
                    <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                      {model.documents.map((doc) => (
                        <li key={doc.id}>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="lift-card flex items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--cream)] p-4"
                          >
                            <span className="flex items-center gap-3 text-sm font-medium text-[var(--charcoal)]">
                              <FileImage size={17} className="shrink-0 text-[var(--bronze)]" />
                              {doc.label}
                            </span>
                            <ArrowUpRight size={16} className="shrink-0 text-[var(--bronze)]" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {model.films.length > 0 && (
                    <div className="mt-6 grid gap-5">
                      {model.films.map((film) => (
                        <FilmPlayer key={film.id} film={film} />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {model.amenities.length > 0 && (
                <section className="border-t border-[var(--line)] pt-9">
                  <p className="editorial-kicker text-[var(--bronze)]">Considered details</p>
                  <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">Amenities &amp; features</h2>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {model.amenities.map((amenity, index) => (
                      <li
                        key={`${amenity}-${index}`}
                        className="rounded-full border border-[var(--line)] bg-[var(--cream)] px-4 py-2 text-xs font-medium text-[var(--charcoal)]"
                      >
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div id="enquire" className="scroll-mt-28 rounded-[1.4rem] border border-[var(--line)] bg-[var(--cream)] p-6 shadow-[0_22px_60px_rgba(24,26,22,0.08)] sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-[var(--bronze)]/35 text-[var(--bronze)]">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[var(--charcoal)]">Talk to our team</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[var(--muted-stone)]">
                      Ask about this development
                    </p>
                  </div>
                </div>
                <div className="my-6 border-t border-[var(--line)]" />
                <h2 className="display-serif text-2xl text-[var(--charcoal)] sm:text-3xl">Make an enquiry.</h2>
                <p className="mt-2 text-xs leading-6 text-[var(--muted-stone)]">
                  Share your details and preferred contact method. The team can follow
                  up with project-specific information.
                </p>
                <div className="mt-6">
                  <EnquiryForm
                    projects={model.projectOptions}
                    defaultProjectSlug={model.defaultProjectSlug}
                    interestLabel={model.interestLabel}
                  />
                </div>
              </div>
              <p className="mt-4 text-[10px] leading-5 text-[var(--muted-stone)]">
                Availability, pricing and specifications may change. Please confirm the
                current details with the Viruksham Estates team.
              </p>
            </aside>
          </div>
        </Container>
      </section>

      {model.modelUrl && <ArchitecturalShowcase modelUrl={model.modelUrl} />}

      {/* Location + related */}
      <section className="border-t border-[var(--line)] bg-[var(--cream)] py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="editorial-kicker text-[var(--bronze)]">Location</p>
              <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">
                Location and next steps.
              </h2>
              <p className="mt-4 flex items-center gap-2 text-sm text-[var(--muted-stone)]">
                <MapPin size={16} className="text-[var(--bronze)]" /> {model.location}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href={mapHref} target="_blank" rel="noreferrer" className="btn-editorial btn-dark">
                View on Google Maps <ArrowUpRight size={15} />
              </a>
              <Link href="/projects" className="btn-editorial btn-outline">
                All projects <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          {model.related}
        </Container>
      </section>
    </div>
  );
}
