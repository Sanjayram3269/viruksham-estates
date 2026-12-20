import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { HeroFadeIn } from "@/components/ui/hero-motion";
import { getAsset, getWorkProject } from "@/lib/media/manifest";

export function Hero() {
  const work = getWorkProject("commercial-complex-chitlapakkam")!;
  const heroAsset = getAsset("commercial-complex-chitlapakkam");

  return (
    <section className="relative isolate overflow-hidden bg-[#14261d] text-[var(--cream)]">
      <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 top-24 h-[520px] w-[520px] rounded-full border border-white/8" aria-hidden="true" />
      <Container className="relative z-10">
        <div className="grid items-center gap-12 py-14 sm:py-16 lg:min-h-[720px] lg:grid-cols-[1.02fr_.98fr] lg:gap-14 lg:py-20">
          <div className="relative">
            <HeroFadeIn delay={0.08}>
              <p className="editorial-kicker text-[var(--champagne)]">Considered living · enduring value</p>
            </HeroFadeIn>
            <HeroFadeIn delay={0.16}>
              <h1 className="display-serif mt-7 text-[clamp(3.3rem,6.6vw,6.5rem)] leading-[0.93] text-[var(--cream)]">
                Space to
                <br />
                <em className="text-[var(--champagne)]">belong.</em>
                <br />
                Room to
                <br />
                become.
              </h1>
            </HeroFadeIn>
            <HeroFadeIn delay={0.26}>
              <p className="mt-8 max-w-md text-[15px] leading-8 text-white/70 sm:text-base">
                Thoughtfully considered spaces shaped around real lives, a sense of
                place and the promise of what comes next.
              </p>
            </HeroFadeIn>
            <HeroFadeIn delay={0.34}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/projects" className="btn-editorial btn-light">
                  Explore our projects <ArrowUpRight size={16} />
                </Link>
                <Link href="/contact" className="btn-editorial btn-outline-light">
                  Start an enquiry <ArrowUpRight size={16} />
                </Link>
              </div>
            </HeroFadeIn>
            <HeroFadeIn delay={0.42}>
              <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/12 pt-6 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-white/55">
                <span className="text-[var(--champagne)]">Viruksham Estates</span>
                <span>Your trust, our commitment</span>
                <a href="#discover" className="inline-flex items-center gap-2 transition hover:text-white">
                  Discover <ArrowDownRight size={15} />
                </a>
              </div>
            </HeroFadeIn>
          </div>

          <HeroFadeIn delay={0.2} className="relative mx-auto w-full max-w-[680px] lg:ml-auto">
            <div className="relative">
              <div className="absolute -right-4 -top-4 h-full w-full rounded-[1.6rem] border border-[var(--champagne)]/35 sm:-right-5 sm:-top-5" aria-hidden="true" />
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] bg-[#0f1b14] shadow-[0_40px_100px_rgba(0,0,0,0.42)] ring-1 ring-white/15 sm:aspect-[5/4]">
                <Image
                  src={heroAsset.src}
                  alt={heroAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c1610]/80 via-transparent to-[#0c1610]/10" />
                <span className="absolute left-5 top-5 rounded-full border border-white/25 bg-[#10140f]/50 px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                  {work.visualLabel}
                </span>
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 rounded-2xl border border-white/15 bg-[#10140f]/55 px-5 py-4 backdrop-blur-xl sm:inset-x-5 sm:bottom-5">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[var(--champagne)]">
                      Featured work · {work.location}
                    </p>
                    <p className="display-serif mt-1 text-2xl text-white sm:text-[1.7rem]">
                      {work.title}
                    </p>
                  </div>
                  <Link
                    href={`/projects/${work.slug}`}
                    aria-label={`View ${work.title}`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--champagne)] text-[var(--charcoal)] transition hover:-translate-y-0.5 hover:bg-white"
                  >
                    <ArrowUpRight size={18} />
                  </Link>
                </div>
              </div>
              <div className="glass-panel float-slow absolute -left-3 -top-7 hidden max-w-[250px] rounded-2xl border border-white/60 p-5 xl:block">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#477044]">The Viruksham outlook</p>
                <p className="display-serif mt-2 text-xl leading-tight text-[var(--charcoal)]">
                  Designed for the life you imagine.
                </p>
              </div>
            </div>
          </HeroFadeIn>
        </div>
      </Container>
      <div id="discover" className="relative z-10 h-px w-full bg-gradient-to-r from-transparent via-[var(--champagne)]/45 to-transparent" />
    </section>
  );
}
