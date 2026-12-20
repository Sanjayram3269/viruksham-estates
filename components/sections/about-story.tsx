import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Compass, Leaf } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import { getAsset } from "@/lib/media/manifest";

export function AboutStory() {
  const photo = getAsset("launch-photo-1");
  return (
    <div className="bg-[var(--ivory)]">
      <section className="relative isolate overflow-hidden bg-[#14261d] py-20 text-[var(--cream)] sm:py-24 lg:py-32">
        <div className="architecture-grid-light absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <div className="absolute -right-40 -top-48 -z-10 h-[34rem] w-[34rem] rounded-full border border-[var(--champagne)]/15" aria-hidden="true" />
        <Container className="grid items-end gap-14 lg:grid-cols-[1.1fr_.72fr] lg:gap-20">
          <div className="max-w-3xl">
            <Eyebrow className="text-[var(--champagne)]">Our philosophy</Eyebrow>
            <p className="editorial-kicker mt-8 text-white/50">A considered approach to place</p>
            <h1 className="display-serif mt-5 text-[clamp(2.9rem,5.8vw,5.4rem)] leading-[0.96] text-[var(--cream)]">
              Building spaces rooted in <em className="text-[var(--champagne)]">trust, permanence</em> and clarity.
            </h1>
            <p className="mt-8 max-w-xl text-base leading-8 text-white/70 sm:text-lg">
              We believe the right space does more than meet a need. It creates room
              for belonging, possibility and a stronger connection to place.
            </p>
            <Link
              href="/founder-journey"
              className="mt-9 inline-flex min-h-12 items-center gap-3 border-b border-[var(--champagne)]/60 pb-3 text-sm font-semibold text-[var(--cream)] transition-colors hover:text-[var(--champagne)]"
            >
              Explore the founder’s journey <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:ml-auto">
            <div className="absolute -right-4 -top-4 h-full w-full rounded-[1.5rem] border border-[var(--champagne)]/35" aria-hidden="true" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-[var(--stone)]">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 1024px) 80vw, 34vw"
                className="object-cover object-center"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e1711]/65 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 rounded-full border border-white/25 bg-[#10140f]/50 px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                Documentary photograph · Site launch
              </span>
            </div>
            <div className="mt-5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/60">
              <span>Thoughtful by design</span>
              <ArrowDownRight size={16} className="text-[var(--champagne)]" />
            </div>
          </div>
        </Container>
      </section>

      <Section className="bg-[var(--ivory)] py-20 sm:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[.72fr_1fr] lg:gap-24">
            <div className="max-w-md">
              <p className="editorial-kicker text-[var(--bronze)]">A point of view</p>
              <h2 className="display-serif mt-6 text-4xl leading-[1.06] text-[var(--charcoal)] sm:text-5xl">
                Real estate is ultimately about people, not just property.
              </h2>
            </div>
            <div className="space-y-6 text-[15px] leading-8 text-[var(--muted-stone)] sm:text-base">
              <p>
                Viruksham Estates approaches development with a long-term view of how
                spaces are planned, experienced and cared for. We value clarity in the
                process and thoughtful decisions in the details.
              </p>
              <p>
                From residential possibilities to carefully considered land and
                commercial spaces, our focus is on helping people make informed choices
                with confidence. As our portfolio grows, we will share project-specific
                details and the people behind the work here.
              </p>
              <div className="grid gap-7 border-t border-[var(--line)] pt-8 sm:grid-cols-2">
                <div className="flex gap-4">
                  <Compass size={20} strokeWidth={1.5} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div>
                    <h3 className="font-[family-name:var(--font-sans)] text-sm font-bold text-[var(--charcoal)]">Place-led thinking</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">Understand the context before shaping the response.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <Leaf size={20} strokeWidth={1.5} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div>
                    <h3 className="font-[family-name:var(--font-sans)] text-sm font-bold text-[var(--charcoal)]">Long-view decisions</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">Consider how a space will serve people over time.</p>
                  </div>
                </div>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-3 pt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition-colors hover:text-[var(--bronze)]"
              >
                Explore the work archive <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
