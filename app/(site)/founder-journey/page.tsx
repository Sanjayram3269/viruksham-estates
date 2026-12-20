import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Compass,
  Landmark,
  Scale,
  Sprout,
  Users,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { MediaGallery } from "@/components/media/media-gallery";
import { founder, roadmapMilestones, type RoadmapIcon } from "@/lib/company";
import { documentaryPhotos, getAsset } from "@/lib/media/manifest";

export const metadata = pageMetadata(
  "The Founder’s Roadmap | Viruksham Estates",
  "Explore the milestones shown in the supplied founder roadmap, with source and verification notes.",
  "/founder-journey"
);

const icons: Record<RoadmapIcon, typeof BriefcaseBusiness> = {
  briefcase: BriefcaseBusiness,
  users: Users,
  building: Building2,
  landmark: Landmark,
  scale: Scale,
  community: Users,
  compass: Compass,
};

export default function FounderJourneyPage() {
  const heroPhoto = getAsset("launch-photo-4");
  const photos = documentaryPhotos.slice(0, 4).map((photo) => ({
    id: photo.id,
    src: photo.src,
    width: photo.width,
    height: photo.height,
    title: photo.caption,
    meta: "Documentary photograph",
    alt: photo.alt,
    note: "Company-supplied site-launch photograph, shown as company context. It is not presented as a portrait of the founder or as tied to a specific milestone.",
  }));

  return (
    <div className="overflow-hidden bg-[var(--ivory)] text-[var(--charcoal)]">
      <section className="relative isolate overflow-hidden bg-[#14261d] text-[var(--cream)]">
        <Image
          src={heroPhoto.src}
          alt={heroPhoto.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0f2017] via-[#0f2017]/92 to-[#0f2017]/55" />
        <Container className="relative py-16 sm:py-24 lg:py-32">
          <Link
            href="/journal"
            className="mb-12 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/75 transition hover:text-[var(--champagne)]"
          >
            <ArrowLeft size={15} /> Back to Journal
          </Link>
          <p className="editorial-kicker text-[var(--champagne)]">
            {founder.name} · {founder.role}
          </p>
          <p className="editorial-kicker mt-3 text-white/55">Founder story · a timeline</p>
          <h1 className="display-serif mt-6 max-w-4xl text-[clamp(3rem,6.4vw,6rem)] leading-[0.94] text-[var(--cream)]">
            A journey shaped by <em className="text-[var(--champagne)]">many chapters.</em>
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-white/75 sm:text-lg">
            From an early professional chapter to real estate, construction, legal
            work and further areas of interest, this visual story follows the
            milestones listed in the roadmap shared with us.
          </p>
          <div className="mt-10 flex flex-wrap gap-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80">
            <span className="rounded-full border border-white/25 px-4 py-2">1994 — 2022</span>
            <span className="rounded-full border border-white/25 px-4 py-2">Founder’s timeline</span>
            <span className="rounded-full border border-white/25 px-4 py-2">Viruksham Estates</span>
          </div>
        </Container>
      </section>

      <section className="border-b border-[var(--line)] bg-[var(--sand)]">
        <Container className="grid gap-8 py-12 md:grid-cols-3 md:gap-10 md:py-16">
          <div>
            <p className="editorial-kicker text-[var(--bronze)]">The through-line</p>
            <h2 className="display-serif mt-4 text-3xl sm:text-4xl">Experience is built in layers.</h2>
          </div>
          <p className="text-[15px] leading-8 text-[var(--muted-stone)]">
            The roadmap brings together different professional settings across
            several decades. Rather than treating it as a list of titles, we present
            it as a sequence of chapters and the themes attached to each one.
          </p>
          <div className="flex items-start gap-4 border-l border-[var(--bronze)]/45 pl-5">
            <Sprout className="mt-1 shrink-0 text-[var(--bronze)]" size={22} />
            <p className="text-[15px] leading-7 text-[var(--muted-stone)]">
              For Viruksham Estates, the public-facing story returns to trust,
              considered decisions and spaces made for real lives.
            </p>
          </div>
        </Container>
      </section>

      <section className="relative py-16 sm:py-20 lg:py-28">
        <Container>
          <div className="mb-12 max-w-3xl">
            <p className="editorial-kicker text-[var(--bronze)]">The milestones</p>
            <h2 className="display-serif type-title mt-5 text-[var(--charcoal)]">
              Seven chapters. <em className="text-[var(--bronze)]">One evolving journey.</em>
            </h2>
            <p className="type-lead mt-5 text-[var(--muted-stone)]">
              Each year below is taken from the supplied roadmap. No founder portrait
              or per-milestone photograph has been supplied, so the timeline leads
              with typography rather than with illustrative stock imagery.
            </p>
          </div>

          <div className="relative">
            <div className="absolute bottom-0 left-[15px] top-2 w-px bg-[var(--line)] md:left-[110px]" aria-hidden="true" />
            <ol className="space-y-8 sm:space-y-10">
              {roadmapMilestones.map((item, index) => {
                const Icon = icons[item.icon];
                return (
                  <li key={item.year} className="relative grid gap-4 pl-12 md:grid-cols-[110px_1fr] md:gap-10 md:pl-0">
                    <span
                      className="absolute left-[8px] top-6 z-10 grid h-4 w-4 place-items-center rounded-full border-2 border-[var(--ivory)] bg-[var(--bronze)] shadow-[0_0_0_1px_var(--bronze)] md:left-[103px]"
                      aria-hidden="true"
                    />
                    <div className="md:pt-4 md:text-right">
                      <span className="display-serif text-3xl leading-none text-[var(--bronze)] sm:text-4xl">
                        {item.year}
                      </span>
                    </div>
                    <article className="lift-card rounded-[1.4rem] border border-[var(--line)] bg-[var(--cream)] p-6 sm:p-8">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-full border border-[var(--bronze)]/35 text-[var(--bronze)]">
                          <Icon size={18} />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--bronze)]">
                          0{index + 1} · {item.tag}
                        </span>
                      </div>
                      <h3 className="display-serif mt-5 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">
                        {item.title}
                      </h3>
                      <p className="mt-4 max-w-2xl text-[15px] leading-8 text-[var(--muted-stone)]">
                        {item.body}
                      </p>
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </Container>
      </section>

      <section className="border-t border-[var(--line)] bg-[var(--sand)] py-16 sm:py-20">
        <Container>
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="editorial-kicker text-[var(--bronze)]">From the ground</p>
              <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">
                Company documentary photographs.
              </h2>
              <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">
                Supplied site-launch photographs are included here as company context,
                not as portraits of the founder.
              </p>
            </div>
          </div>
          <MediaGallery items={photos} variant="photos" />
        </Container>
      </section>

      <section className="bg-[#14261d] py-16 text-[var(--cream)] sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[1fr_.8fr] lg:items-center">
          <div>
            <p className="editorial-kicker text-[var(--champagne)]">The next chapter</p>
            <h2 className="display-serif mt-4 text-4xl leading-tight sm:text-5xl">
              A considered approach to <em className="text-[var(--champagne)]">places that matter.</em>
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/75">
              Viruksham Estates presents its work through a focus on trust, thoughtful
              planning and long-term value. As projects and company milestones are
              confirmed, this story can grow with them.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[.05] p-7 sm:p-9">
            <p className="editorial-kicker text-[var(--champagne)]">Explore further</p>
            <Link href="/about" className="mt-5 flex items-center justify-between border-b border-white/15 py-4 text-base font-semibold transition hover:text-[var(--champagne)]">
              Our story <ArrowUpRight size={17} />
            </Link>
            <Link href="/projects" className="flex items-center justify-between border-b border-white/15 py-4 text-base font-semibold transition hover:text-[var(--champagne)]">
              Explore projects <ArrowUpRight size={17} />
            </Link>
            <Link href="/contact" className="flex items-center justify-between py-4 text-base font-semibold transition hover:text-[var(--champagne)]">
              Start a conversation <ArrowUpRight size={17} />
            </Link>
            <Link href="/journal" className="mt-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/60 transition hover:text-white">
              <ArrowLeft size={13} /> Back to Journal
            </Link>
          </div>
        </Container>
      </section>
      <div className="bg-[var(--ivory)] py-6">
        <Container>
          <p className="max-w-4xl text-xs leading-6 text-[var(--muted-stone)]">
            Editorial note: professional roles and dates on this page reflect the
            roadmap image supplied for this website update. They have not been
            independently verified. Replace or add approved founder, team and project
            photography when it becomes available.
          </p>
        </Container>
      </div>
    </div>
  );
}
