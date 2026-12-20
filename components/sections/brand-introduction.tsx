import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import { getAsset } from "@/lib/media/manifest";

export function BrandIntroduction() {
  const photo = getAsset("launch-photo-3");
  return (
    <Section className="relative overflow-hidden bg-[var(--ivory)]">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[.36fr_1fr] lg:gap-20">
          <div className="flex flex-col items-start justify-between gap-6">
            <Eyebrow>The Viruksham approach</Eyebrow>
            <span className="hidden h-28 w-px bg-gradient-to-b from-[var(--bronze)] to-transparent lg:block" aria-hidden="true" />
            <p className="hidden max-w-[190px] text-xs leading-6 text-[var(--muted-stone)] lg:block">
              A considered approach to the places that shape our lives.
            </p>
          </div>
          <div>
            <h2 className="display-serif max-w-5xl text-4xl leading-[1.08] text-[var(--charcoal)] sm:text-5xl lg:text-[3.9rem]">
              Spaces should do more than occupy land. They should create a sense of{" "}
              <em className="text-[var(--bronze)]">belonging, possibility and permanence.</em>
            </h2>
            <div className="mt-9 grid gap-8 border-t border-[var(--line)] pt-7 sm:grid-cols-[1fr_auto] sm:items-end">
              <p className="type-lead max-w-xl text-[var(--muted-stone)]">
                We approach real estate with architectural care, thoughtful planning
                and enduring values — keeping the people who will use each space at
                the centre of every decision.
              </p>
              <Link
                href="/about"
                className="group inline-flex w-fit items-center gap-3 border-b border-[var(--bronze)] pb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
              >
                Learn about our vision <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>

        <figure className="group relative mt-14 overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--sand)] sm:mt-20">
          <div className="relative aspect-[16/10] sm:aspect-[16/6]">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 1400px) 100vw, 1400px"
              className="media-image object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#10140f]/72 via-[#10140f]/20 to-transparent" />
            <figcaption className="absolute inset-x-5 bottom-5 flex flex-col gap-3 sm:inset-x-8 sm:bottom-7 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[var(--champagne)]">
                  From the field · Documentary photograph
                </p>
                <p className="display-serif mt-1 max-w-xl text-2xl leading-tight text-white sm:text-3xl">
                  A company story shaped on the ground, with the people who are part of it.
                </p>
              </div>
              <Link
                href="/about"
                className="inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-[#10140f]/35 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Our story <ArrowRight size={14} />
              </Link>
            </figcaption>
          </div>
        </figure>
      </Container>
    </Section>
  );
}
