import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { workingPrinciples } from "@/lib/company";

export function WhyViruksham() {
  return (
    <Section className="relative overflow-hidden bg-[var(--sand)]">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[.82fr_1.18fr] lg:gap-24">
          <div className="self-start lg:sticky lg:top-32">
            <p className="editorial-kicker text-[var(--bronze)]">What guides us</p>
            <h2 className="display-serif type-title mt-6 text-[var(--charcoal)]">
              The details make the <em className="text-[var(--bronze)]">difference.</em>
            </h2>
            <p className="type-lead mt-6 max-w-md text-[var(--muted-stone)]">
              Our principles shape how we think about land, architecture and the
              experience of making a property decision. They are commitments to work
              towards — not substitute claims for proof.
            </p>
            <Link
              href="/about"
              className="mt-8 inline-flex items-center gap-2 border-b border-[var(--bronze)] pb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
            >
              Read our story <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            {workingPrinciples.map((principle) => (
              <article
                key={principle.number}
                className="group grid gap-4 border-t border-[#c9bfae] py-9 first:border-t-0 first:pt-0 sm:grid-cols-[80px_1fr] sm:gap-8 lg:py-11"
              >
                <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                  <span className="display-serif text-4xl text-[var(--bronze)] sm:text-5xl">
                    {principle.number}
                  </span>
                  <span className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[var(--muted-stone)]">
                    Principle
                  </span>
                </div>
                <div>
                  <h3 className="display-serif text-3xl leading-tight text-[var(--charcoal)] transition group-hover:text-[var(--bronze)] sm:text-4xl">
                    {principle.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[15px] leading-8 text-[var(--muted-stone)]">
                    {principle.description}
                  </p>
                  <span className="mt-5 block h-px w-12 bg-[var(--bronze)]/50 transition-all duration-500 group-hover:w-24" aria-hidden="true" />
                </div>
              </article>
            ))}
            <p className="border-t border-[#c9bfae] pt-6 text-[11px] leading-6 text-[var(--muted-stone)]">
              These principles are the company’s working commitments. Project-specific
              facts are confirmed directly by the Viruksham Estates team.
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}
