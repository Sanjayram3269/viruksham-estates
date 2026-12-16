import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Compass, Leaf, PenLine } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { JournalCard } from "@/components/journal/journal-card";
import { getJournalPosts } from "@/lib/journal/public";

export async function JournalGrid() {
  const journalPosts = await getJournalPosts();

  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      <section className="relative isolate overflow-hidden bg-[var(--charcoal)] text-[var(--ivory)]">
        <div className="architecture-grid absolute inset-0 opacity-[0.08]" aria-hidden="true" />
        <div className="absolute -right-40 -top-48 h-[620px] w-[620px] rounded-full border border-white/10" aria-hidden="true" />
        <div className="absolute -right-16 -top-24 h-[370px] w-[370px] rounded-full border border-white/10" aria-hidden="true" />
        <Container className="relative py-20 sm:py-24 lg:py-32">
          <div className="max-w-4xl">
            <div className="mb-7 flex items-center gap-3">
              <span className="h-px w-10 bg-[var(--bronze)]" />
              <span className="editorial-kicker text-white/60">The Viruksham journal</span>
            </div>
            <h1 className="display-serif text-5xl leading-[.98] text-[var(--ivory)] sm:text-6xl lg:text-8xl">
              Thoughts on place, <span className="italic text-[var(--champagne)]">space</span> and possibility.
            </h1>
            <p className="mt-7 max-w-2xl text-sm leading-8 text-white/65 sm:text-base">
              Perspectives on considered development, architecture and the decisions that shape where we live and work.
            </p>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-4 border-t border-white/15 pt-6 text-[10px] font-semibold uppercase tracking-[.17em] text-white/55">
            <span className="inline-flex items-center gap-2"><BookOpen size={14} className="text-[var(--champagne)]" /> Ideas & insights</span>
            <span className="inline-flex items-center gap-2"><Compass size={14} className="text-[var(--champagne)]" /> Perspectives on place</span>
            <span className="inline-flex items-center gap-2"><PenLine size={14} className="text-[var(--champagne)]" /> Stories in progress</span>
          </div>
        </Container>
      </section>

      <Section className="bg-[var(--background)]">
        <Container className="space-y-12">
          <Link href="/founder-journey" className="group grid overflow-hidden border border-[var(--soft-border)] bg-white transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(28,29,26,.12)] md:grid-cols-[.95fr_1.05fr]">
            <div className="relative min-h-[260px] overflow-hidden bg-[var(--stone)]">
              <Image
                width={1400}
                height={1000}
                sizes="(max-width: 768px) 100vw, 50vw"
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"
                alt="Modern residential architecture surrounded by greenery"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute left-6 top-6 border border-white/40 bg-[var(--charcoal)]/75 px-4 py-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--ivory)] backdrop-blur">Founder’s story</span>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <p className="editorial-kicker text-[var(--bronze)]">1994 — 2022 / A visual timeline</p>
              <h2 className="display-serif mt-4 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl lg:text-5xl">The founder’s roadmap: a journey through many chapters.</h2>
              <p className="mt-5 text-sm leading-7 text-[var(--muted-stone)] sm:text-base">
                Explore the professional milestones, businesses and themes shown in the roadmap shared with us — presented as a visual, long-form editorial story.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.13em] text-[var(--bronze)]">
                Read the full story <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
              </span>
            </div>
          </Link>

          <div className="flex flex-col justify-between gap-4 border-b border-[var(--soft-border)] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="editorial-kicker text-[var(--bronze)]">From our desk</p>
              <h2 className="display-serif mt-3 text-4xl text-[var(--charcoal)] sm:text-5xl">Notes worth a pause.</h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-[var(--muted-stone)]">A developing editorial space for useful, grounded conversations about property and place.</p>
          </div>

          {journalPosts.length === 0 ? (
            <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
              <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden border border-[var(--soft-border)] bg-[var(--stone)] p-7 sm:min-h-[390px] sm:p-10">
                <div className="absolute -right-12 -top-14 h-72 w-72 rounded-full border border-[var(--charcoal)]/10" aria-hidden="true" />
                <div className="absolute -right-1 top-2 h-52 w-52 rounded-full border border-[var(--charcoal)]/10" aria-hidden="true" />
                <span className="relative flex h-12 w-12 items-center justify-center border border-[var(--soft-border)] bg-[var(--background)] text-[var(--bronze)]"><Leaf size={21} /></span>
                <div className="relative max-w-lg">
                  <p className="editorial-kicker text-[var(--bronze)]">First edition / in preparation</p>
                  <h3 className="display-serif mt-3 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">Good places begin with good questions.</h3>
                  <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">Our first stories are being prepared. We will publish practical perspectives here when they are ready to share.</p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                <article className="lift-card border border-[var(--soft-border)] bg-white p-6 sm:p-7">
                  <span className="editorial-kicker text-[var(--bronze)]">Perspective 01</span>
                  <h3 className="display-serif mt-3 text-2xl text-[var(--charcoal)]">Reading a place before reading a plan.</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--muted-stone)]">A future conversation about context, access and the qualities that make a location work.</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-[var(--bronze)]">Editorial concept <ArrowUpRight size={13} /></span>
                </article>
                <article className="lift-card border border-[var(--soft-border)] bg-white p-6 sm:p-7">
                  <span className="editorial-kicker text-[var(--bronze)]">Perspective 02</span>
                  <h3 className="display-serif mt-3 text-2xl text-[var(--charcoal)]">The everyday life of a well-made space.</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--muted-stone)]">A future story about light, movement and the details that make a space feel considered.</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-[var(--bronze)]">Editorial concept <ArrowUpRight size={13} /></span>
                </article>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {journalPosts.map((post) => <JournalCard key={post.id} post={post} />)}
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-[var(--soft-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[var(--muted-stone)]">Have a question about an upcoming development?</p>
            <Link href="/contact" className="inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]">
              Start a conversation <ArrowUpRight size={14} />
            </Link>
          </div>
        </Container>
      </Section>
    </div>
  );
}
