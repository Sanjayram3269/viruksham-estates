import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { HeroFadeIn } from "@/components/ui/hero-motion";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#f4f1ea]">
      <div className="pointer-events-none absolute -right-40 top-0 h-[680px] w-[680px] rounded-full border border-[#a77c51]/10" />
      <div className="pointer-events-none absolute -right-16 top-20 h-[500px] w-[500px] rounded-full border border-[#a77c51]/10" />
      <Container className="relative z-10">
        <div className="grid min-h-[690px] items-center gap-12 py-14 lg:min-h-[760px] lg:grid-cols-[.88fr_1.12fr] lg:gap-10 lg:py-16">
          <div className="relative z-10 py-5 lg:py-10">
            <HeroFadeIn delay={0.1}>
              <div className="mb-8 flex items-center gap-3">
                <span className="h-px w-10 bg-[#a77c51]" />
                <span className="editorial-kicker text-[#777267]">Considered living · enduring value</span>
              </div>
            </HeroFadeIn>
            <HeroFadeIn delay={0.2}>
              <h1 className="display-serif max-w-[720px] text-[clamp(3.5rem,7.2vw,7rem)] leading-[.91] text-[#292b27]">
                Space to
                <br />
                <span className="italic text-[#a77c51]">belong.</span>
                <br />
                Room to
                <br />
                become.
              </h1>
            </HeroFadeIn>
            <HeroFadeIn delay={0.34}>
              <p className="mt-8 max-w-md text-[15px] leading-7 text-[#69685f] sm:text-base">
                Thoughtfully considered spaces shaped around real lives, a sense of place and the promise of what comes next.
              </p>
            </HeroFadeIn>
            <HeroFadeIn delay={0.46}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/projects" className="group inline-flex min-h-13 items-center justify-center gap-8 rounded-full bg-[#292b27] px-6 py-4 text-sm font-semibold text-[#f4f1ea] shadow-[0_14px_30px_rgba(36,37,34,.13)] transition hover:-translate-y-1 hover:bg-[#a77c51]">
                  Explore our projects <ArrowUpRight size={16} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link href="/contact" className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full border border-[#cfc6b8] px-6 py-4 text-sm font-semibold text-[#343b32] transition hover:border-[#a77c51] hover:bg-white/60">
                  Start an enquiry <ArrowRight size={15} />
                </Link>
              </div>
            </HeroFadeIn>
            <HeroFadeIn delay={0.58}>
              <div className="mt-12 flex items-center gap-5 border-t border-[#d9d2c6] pt-5">
                <div className="flex -space-x-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f4f1ea] bg-[#ded2bf] text-[10px] font-semibold text-[#343b32]">V</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f4f1ea] bg-[#b8b5a8] text-[10px] font-semibold text-[#343b32]">E</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f4f1ea] bg-[#e5c4b4] text-[10px] font-semibold text-[#343b32]">+</span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#343b32]">Every detail has a purpose</p>
                  <p className="mt-0.5 text-[11px] text-[#777267]">A considered approach to every space.</p>
                </div>
              </div>
            </HeroFadeIn>
          </div>
          <HeroFadeIn delay={0.24} className="relative mx-auto w-full max-w-[700px] lg:ml-auto">
            <div className="relative">
              <div className="absolute -right-3 -top-3 h-full w-full rounded-[1.6rem] border border-[#a77c51]/45 sm:-right-5 sm:-top-5" />
              <div className="relative aspect-[4/4.25] overflow-hidden rounded-[1.6rem] bg-[#d8d0c3] shadow-[0_38px_100px_rgba(36,37,34,.20)] ring-1 ring-white/50 sm:aspect-[4/4.1]">
                <Image
                  width={1400}
                  height={1500}
                  sizes="(max-width: 768px) 100vw, 52vw"
                  src="/viruksham-asset/Construction%20Site%20Photos/Commercial%20Complex%20%40%20Chitlapakkam.jpeg"
                  alt="Company-supplied photograph of the commercial complex in Chitlapakkam"
                  className="h-full min-h-[420px] w-full object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171916]/35 via-transparent to-transparent" />
                <span className="absolute bottom-4 right-4 bg-[#222522]/85 px-3 py-1.5 text-[10px] tracking-wide text-white">Company project photograph</span>
              </div>
              <div className="glass-panel float-slow absolute -bottom-7 left-3 max-w-[290px] rounded-2xl border border-white/65 p-5 shadow-[0_22px_55px_rgba(36,37,34,.16)] sm:-left-9 sm:p-6">
                <p className="editorial-kicker text-[#477044]">The Viruksham outlook</p>
                <p className="display-serif mt-2 text-xl leading-tight text-[#292b27] sm:text-2xl">Designed for the life you imagine.</p>
              </div>
              <div className="absolute -right-2 top-8 hidden -rotate-90 origin-right text-[9px] font-semibold uppercase tracking-[.32em] text-[#343b32]/55 sm:block">Spaces with meaning · Est. with intention</div>
            </div>
            <a href="#discover" className="mt-12 inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.22em] text-[#777267] transition hover:text-[#a77c51]">
              Discover the difference <ArrowDownRight size={16} />
            </a>
          </HeroFadeIn>
        </div>
      </Container>
      <div id="discover" className="h-px w-full bg-gradient-to-r from-transparent via-[#a77c51]/30 to-transparent" />
    </section>
  );
}
