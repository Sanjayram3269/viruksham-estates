import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { workingPrinciples } from "@/lib/company";

const values = [
  {
    number: "01",
    title: "Quality First",
    description: "Prioritizing structural standards and spatial efficiency in every project.",
  },
  {
    number: "02",
    title: "Complete Transparency",
    description: "Ensuring all land documentation, approvals, and terms are fully open and clear.",
  },
  {
    number: "03",
    title: "Customer Commitment",
    description: "Dedicated support throughout the journey from inquiry to property possession.",
  },
];

export function CompanyValues() {
  return (
    <Section className="border-y border-[var(--line)] bg-[var(--sand)] py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <div className="self-start">
            <p className="editorial-kicker text-[var(--bronze)]">The principles</p>
            <h2 className="display-serif type-title mt-6 text-[var(--charcoal)]">
              What guides <em className="text-[var(--bronze)]">us.</em>
            </h2>
            <p className="type-lead mt-6 max-w-md text-[var(--muted-stone)]">
              The core tenets behind every Viruksham Estates project, and the
              commitments we bring to each decision.
            </p>
            <Link
              href="/projects"
              className="mt-8 inline-flex items-center gap-2 border-b border-[var(--bronze)] pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
            >
              See the work <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            <div className="grid gap-px border border-[#cfc5b4] bg-[#cfc5b4] sm:grid-cols-3">
              {values.map((value) => (
                <article key={value.number} className="group flex min-h-64 flex-col bg-[var(--ivory)] p-6 transition-colors duration-300 hover:bg-[var(--cream)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="display-serif text-3xl text-[var(--bronze)]">{value.number}</span>
                    <ArrowUpRight size={17} strokeWidth={1.5} className="text-[var(--muted-stone)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--bronze)]" />
                  </div>
                  <div className="mt-auto pt-10">
                    <h3 className="display-serif text-2xl text-[var(--charcoal)]">{value.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-[var(--muted-stone)]">{value.description}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted-stone)]">
                Working commitments
              </p>
              <ul className="mt-4 border-t border-[#c9bfae]">
                {workingPrinciples.map((principle) => (
                  <li key={principle.number} className="grid grid-cols-[44px_1fr] items-start gap-4 border-b border-[#c9bfae] py-4">
                    <span className="display-serif text-xl text-[var(--bronze)]">{principle.number}</span>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="flex items-center gap-2 text-sm font-bold text-[var(--charcoal)]">
                        <Check size={14} className="text-[var(--bronze)]" />
                        {principle.title}
                      </span>
                      <span className="text-sm leading-6 text-[var(--muted-stone)]">— {principle.description}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
