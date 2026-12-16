import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";

const values = [
  { number: "01", title: "Quality First", description: "Prioritizing structural standards and spatial efficiency in every project." },
  { number: "02", title: "Complete Transparency", description: "Ensuring all land documentation, approvals, and terms are fully open and clear." },
  { number: "03", title: "Customer Commitment", description: "Dedicated support throughout the journey from inquiry to property possession." },
];

export function CompanyValues() {
  return (
    <Section className="border-y border-[var(--soft-border)] bg-[var(--stone)]/55 py-20 sm:py-28">
      <Container className="space-y-14">
        <div className="max-w-2xl">
          <SectionHeading eyebrow="The principles" title="What guides us" description="The core tenets behind every Viruksham Estates project." />
        </div>
        <div className="grid gap-px border border-[var(--soft-border)] bg-[var(--soft-border)] md:grid-cols-3">
          {values.map((value) => (
            <article key={value.number} className="group flex min-h-64 flex-col bg-[var(--ivory)] p-7 transition-colors duration-300 hover:bg-white sm:p-9">
              <div className="flex items-center justify-between">
                <span className="display-serif text-3xl text-[var(--bronze)]">{value.number}</span>
                <ArrowUpRight size={18} strokeWidth={1.4} className="text-[var(--muted-stone)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--bronze)]" />
              </div>
              <div className="mt-auto pt-12">
                <h3 className="display-serif text-2xl text-[var(--charcoal)] sm:text-[1.7rem]">{value.title}</h3>
                <p className="mt-3 max-w-sm text-sm leading-7 text-[var(--muted-stone)]">{value.description}</p>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
