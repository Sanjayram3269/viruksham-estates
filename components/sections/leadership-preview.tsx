import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { leadership } from "@/lib/content";

export function LeadershipPreview() {
  return (
    <Section className="border-y border-[var(--soft-border)] bg-[var(--stone)]/55 py-20 sm:py-28">
      <Container className="space-y-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <SectionHeading eyebrow="Leadership" title="Guided by experience" description="The team driving Viruksham Estates forward." />
          </div>
          <span className="editorial-kicker text-[var(--muted-stone)]">People behind the perspective</span>
        </div>

        {leadership.length === 0 ? (
          <div className="border-y border-[var(--soft-border)] py-10">
            <EmptyState
              title="Leadership profiles will be published here."
              description="Our executive team and strategic advisors will be introduced shortly."
            />
          </div>
        ) : (
          <div className="grid gap-px border border-[var(--soft-border)] bg-[var(--soft-border)] md:grid-cols-3">
            {leadership.map((member, index) => (
              <article key={member.id} className="group flex min-h-64 flex-col bg-[var(--ivory)] p-7 sm:p-9">
                <div className="flex items-center justify-between">
                  <span className="display-serif text-3xl text-[var(--bronze)]">{String(index + 1).padStart(2, "0")}</span>
                  <ArrowUpRight size={18} strokeWidth={1.4} className="text-[var(--muted-stone)] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
                <div className="mt-auto pt-12">
                  <h3 className="display-serif text-2xl text-[var(--charcoal)]">{member.name}</h3>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[.18em] text-[var(--bronze)]">{member.role}</p>
                  {member.bio && <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">{member.bio}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
