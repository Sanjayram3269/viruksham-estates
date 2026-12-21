import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Compass, Leaf, PenLine } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { JournalCard } from "@/components/journal/journal-card";
import { getJournalPosts } from "@/lib/journal/public";
import { getAsset } from "@/lib/media/manifest";

export async function JournalGrid() {
  const journalPosts = await getJournalPosts();
  const founderPhoto = getAsset("launch-photo-4");
  const heroPhoto = getAsset("gopal-house-east-tambaram");
  const [featured, ...rest] = journalPosts;

  return (
    <div className="bg-[var(--ivory)] text-[var(--charcoal)]">
      <section className="relative isolate overflow-hidden bg-[#14261d] text-[var(--cream)]">
        <Image
          src={heroPhoto.src}
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-right opacity-25"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#14261d] via-[#14261d]/92 to-[#14261d]/55" aria-hidden="true" />
        <div className="architecture-grid-light pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-40 -top-48 h-[620px] w-[620px] rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 -top-24 h-[370px] w-[370px] rounded-full border border-white/10" aria-hidden="true" />
        <Container className="relative py-20 sm:py-24 lg:py-32">
          <div className="max-w-4xl">
            <p className="editorial-kicker text-[var(--champagne)]">The Viruksham journal</p>
            <h1 className="display-serif mt-6 text-[clamp(3rem,6.6vw,6.25rem)] leading-[0.94] text-[var(--cream)]">
              Thoughts on place, <em className="text-[var(--champagne)]">space</em> and possibility.
            </h1>
            <p className="mt-7 max-w-2xl text-[15px] leading-8 text-white/65 sm:text-base">
              Perspectives on considered development, architecture and the decisions
              that shape where we live and work.
            </p>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-4 border-t border-white/15 pt-6 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/55">
            <span className="inline-flex items-center gap-2">
              <BookOpen size={14} className="text-[var(--champagne)]" /> Ideas &amp; insights
            </span>
            <span className="inline-flex items-center gap-2">
              <Compass size={14} className="text-[var(--champagne)]" /> Perspectives on place
            </span>
            <span className="inline-flex items-center gap-2">
              <PenLine size={14} className="text-[var(--champagne)]" /> Stories in progress
            </span>
          </div>
        </Container>
      </section>

      <Section className="bg-[var(--ivory)] py-16 sm:py-20 lg:py-24">
        <Container>
          {/* Founder story feature */}
          <Link
            href="/founder-journey"
            className="group grid overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--cream)] transition duration-500 hover:-translate-y-1 hover:border-[var(--bronze)] hover:shadow-[0_26px_70px_rgba(28,29,26,.12)] md:grid-cols-[.95fr_1.05fr]"
          >
            <div className="relative min-h-[280px] overflow-hidden bg-[var(--sand)]">
              <Image
                src={founderPhoto.src}
                alt={founderPhoto.alt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="media-image object-cover object-center"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10140f]/60 via-transparent to-transparent" />
              <span className="absolute left-6 top-6 rounded-full border border-white/30 bg-[#141813]/55 px-4 py-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-[var(--cream)] backdrop-blur-md">
                Founder’s story · Documentary context
              </span>
              <span className="absolute bottom-5 left-6 right-6 text-[9.5px] font-medium uppercase tracking-[0.16em] text-white/75">
                Company-supplied site-launch photograph
              </span>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <p className="editorial-kicker text-[var(--bronze)]">1994 — 2022 · A visual timeline</p>
              <h2 className="display-serif mt-5 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl lg:text-5xl">
                The founder’s roadmap: a journey through many chapters.
              </h2>
              <p className="mt-5 text-[15px] leading-8 text-[var(--muted-stone)]">
                Explore the professional milestones, businesses and themes shown in
                the roadmap shared with us — presented as a visual, long-form
                editorial story.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--bronze)]">
                Read the full story <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
              </span>
            </div>
          </Link>

          <div className="mt-16 flex flex-col justify-between gap-4 border-b border-[var(--line)] pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="editorial-kicker text-[var(--bronze)]">From our desk</p>
              <h2 className="display-serif mt-4 text-4xl text-[var(--charcoal)] sm:text-5xl">
                Notes worth a pause.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-[var(--muted-stone)]">
              A developing editorial space for useful, grounded conversations about
              property and place.
            </p>
          </div>

          {journalPosts.length === 0 ? (
            <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
              <div className="relative flex min-h-[360px] flex-col justify-between overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--sand)] p-8 sm:min-h-[400px] sm:p-11">
                <span className="pointer-events-none absolute -right-10 -top-14 font-[family-name:var(--font-display)] text-[16rem] leading-none text-[var(--charcoal)]/[0.05]" aria-hidden="true">
                  V
                </span>
                <span className="relative grid h-12 w-12 place-items-center rounded-full border border-[var(--bronze)]/40 text-[var(--bronze)]">
                  <Leaf size={21} />
                </span>
                <div className="relative max-w-lg">
                  <p className="editorial-kicker text-[var(--bronze)]">First edition · in preparation</p>
                  <h3 className="display-serif mt-4 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">
                    Good places begin with good questions.
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">
                    Our first stories are being prepared. They will be published here
                    when they are ready to share. No placeholder articles are shown as
                    if they were published work.
                  </p>
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted-stone)]">
                  Themes in preparation
                </p>
                <ul className="mt-5 border-t border-[var(--line)]">
                  <li className="grid grid-cols-[44px_1fr] gap-4 border-b border-[var(--line)] py-6">
                    <span className="display-serif text-2xl text-[var(--bronze)]">01</span>
                    <div>
                      <p className="display-serif text-2xl leading-snug text-[var(--charcoal)]">
                        Reading a place before reading a plan.
                      </p>
                      <p className="mt-2 text-sm leading-7 text-[var(--muted-stone)]">
                        A future conversation about context, access and the qualities
                        that make a location work.
                      </p>
                      <p className="mt-3 text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--bronze)]">
                        Editorial concept · not yet published
                      </p>
                    </div>
                  </li>
                  <li className="grid grid-cols-[44px_1fr] gap-4 border-b border-[var(--line)] py-6">
                    <span className="display-serif text-2xl text-[var(--bronze)]">02</span>
                    <div>
                      <p className="display-serif text-2xl leading-snug text-[var(--charcoal)]">
                        The everyday life of a well-made space.
                      </p>
                      <p className="mt-2 text-sm leading-7 text-[var(--muted-stone)]">
                        A future story about light, movement and the details that make a
                        space feel considered.
                      </p>
                      <p className="mt-3 text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--bronze)]">
                        Editorial concept · not yet published
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featured && (
                <JournalCard post={featured} featured className="md:col-span-2 lg:col-span-2" />
              )}
              {rest.map((post) => (
                <JournalCard key={post.id} post={post} />
              ))}
            </div>
          )}

          <div className="mt-14 flex flex-col gap-4 border-t border-[var(--line)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[var(--muted-stone)]">
              Have a question about an upcoming development?
            </p>
            <Link
              href="/contact"
              className="inline-flex w-fit items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
            >
              Start a conversation <ArrowUpRight size={14} />
            </Link>
          </div>
        </Container>
      </Section>
    </div>
  );
}
