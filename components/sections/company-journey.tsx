import React from "react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { timeline } from "@/lib/content";

export function CompanyJourney() {
  return (
    <Section className="bg-[var(--ivory)] py-20 sm:py-28">
      <Container className="space-y-14">
        <div className="grid gap-6 lg:grid-cols-[.8fr_1fr] lg:items-end">
          <SectionHeading eyebrow="Milestones" title="Our journey" description="A timeline of growth and project developments." />
          <p className="max-w-md text-sm leading-7 text-[var(--muted-stone)] lg:justify-self-end">A considered view of the steps that shape our work. Published milestones will appear here as they are confirmed.</p>
        </div>

        {timeline.length === 0 ? (
          <div className="border-y border-[var(--soft-border)] py-10">
            <EmptyState
              title="Timeline details are currently being updated."
              description="Historical milestones and key company achievements will be showcased here."
            />
          </div>
        ) : (
          <ol className="relative ml-2 border-l border-[var(--soft-border)]">
            {timeline.map((item, index) => (
              <li key={item.id} className="relative grid gap-3 pb-12 pl-8 last:pb-0 sm:grid-cols-[150px_1fr] sm:gap-10 sm:pl-12">
                <span className="absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full border border-[var(--bronze)] bg-[var(--ivory)]" aria-hidden="true" />
                <span className="editorial-kicker pt-1 text-[var(--bronze)]">{item.year}</span>
                <div className="max-w-2xl">
                  <h3 className="display-serif text-2xl text-[var(--charcoal)] sm:text-3xl">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--muted-stone)]">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Container>
    </Section>
  );
}
