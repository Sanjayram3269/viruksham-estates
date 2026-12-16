import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { HeroFadeIn } from "@/components/ui/hero-motion";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[var(--background)]">
      <div className="absolute inset-x-0 top-0 -z-10 h-full bg-[linear-gradient(90deg,#f4f1ea_0%,rgba(244,241,234,.98)_30%,rgba(244,241,234,.76)_53%,rgba(36,37,34,.08)_100%)] lg:bg-[linear-gradient(90deg,#f4f1ea_0%,rgba(244,241,234,.97)_28%,rgba(244,241,234,.70)_48%,rgba(36,37,34,.06)_100%)]" />
      <div className="absolute inset-y-0 right-0 -z-20 hidden w-[67%] lg:block">
        <img
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=90"
          alt="Illustrative contemporary residence opening onto a landscaped terrace"
          className="h-full w-full object-cover object-center"
          fetchPriority="high"
        />
      </div>
      <div className="absolute inset-x-0 top-0 -z-20 h-[420px] lg:hidden">
        <img
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-[var(--background)]/45 to-[var(--background)]" />
      </div>
      <Container className="relative">
        <div className="grid min-h-[760px] items-center py-20 lg:min-h-[790px] lg:grid-cols-[.82fr_1.18fr] lg:py-24">
          <div className="relative z-10 max-w-[650px]">
            <HeroFadeIn delay={0.08}>
              <div className="mb-8 flex items-center gap-3">
                <span className="h-px w-10 bg-[var(--bronze)]" />
                <span className="editorial-kicker text-[var(--muted-strong)]">A considered approach to real estate</span>
              </div>
            </HeroFadeIn>
            <HeroFadeIn delay={0.18}>
              <h1 className="display-serif text-[clamp(3.7rem,7.2vw,7.5rem)] leading-[.91] text-[var(--graphite)]">
                Space to
                <br />
                <span className="italic text-[var(--bronze-dark)]">belong.</span>
                <br />
                Room to
                <br />
                <span className="italic">become.</span>
              </h1>
            </HeroFadeIn>
            <HeroFadeIn delay={0.3}>
              <p className="mt-8 max-w-[440px] text-base leading-8 text-[var(--muted-strong)] sm:text-lg">
                Thoughtfully considered spaces, grounded in place and shaped around the lives that unfold within them.
              </p>
            </HeroFadeIn>
            <HeroFadeIn delay={0.42}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/projects" className="group inline-flex min-h-14 items-center justify-center gap-8 bg-[var(--graphite)] px-7 py-4 text-xs font-semibold uppercase tracking-[.13em] text-white transition hover:-translate-y-1 hover:bg-[var(--bronze-dark)]">
                  Explore our projects <ArrowUpRight size={16} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
                </Link>
                <Link href="/about" className="inline-flex min-h-14 items-center justify-center gap-3 border border-[var(--border-strong)] bg-[var(--surface)]/70 px-7 py-4 text-xs font-semibold uppercase tracking-[.13em] text-[var(--graphite)] transition hover:border-[var(--graphite)] hover:bg-white">
                  Discover our story
                </Link>
              </div>
            </HeroFadeIn>
            <HeroFadeIn delay={0.54}>
              <div className="mt-16 flex items-center gap-5 border-t border-[var(--border-strong)]/80 pt-5">
                <span className="display-serif text-3xl italic text-[var(--bronze-dark)]">01</span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--graphite)]">Your Trust, Our Commitment</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">A considered approach to every space.</p>
                </div>
              </div>
            </HeroFadeIn>
          </div>
          <div className="hidden lg:block" aria-hidden="true" />
          <a href="#discover" className="absolute bottom-8 left-0 inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] text-[var(--muted-strong)] transition hover:text-[var(--bronze-dark)]">
            Scroll to explore <ArrowDown size={14} />
          </a>
          <span className="absolute bottom-8 right-0 hidden text-[9px] font-semibold uppercase tracking-[.25em] text-[var(--muted)] lg:block">Illustrative imagery · To be replaced with approved company media</span>
        </div>
      </Container>
      <div id="discover" className="h-px w-full bg-[var(--border)]" />
    </section>
  );
}
