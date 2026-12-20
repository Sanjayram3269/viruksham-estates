import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { roadmapMilestones, founder } from "@/lib/company";

export function FounderStory() {
  return (
    <Section className="relative overflow-hidden bg-[var(--ivory)]">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
          <div className="self-start">
            <p className="editorial-kicker text-[var(--bronze)]">The founder’s journey</p>
            <h2 className="display-serif type-title mt-6 text-[var(--charcoal)]">
              A journey shaped by <em className="text-[var(--bronze)]">many chapters.</em>
            </h2>
            <p className="type-lead mt-6 max-w-md text-[var(--muted-stone)]">
              From an early professional chapter to real estate, construction, legal
              work and further areas of interest, the story follows the milestones
              listed in the founder’s roadmap.
            </p>
            <p className="mt-5 text-xs uppercase tracking-[0.17em] text-[var(--muted-stone)]">
              {founder.name} · {founder.role}
            </p>
            <Link
              href="/founder-journey"
              className="btn-editorial btn-dark mt-8"
            >
              Read the founder’s roadmap <ArrowUpRight size={16} />
            </Link>
          </div>

          <ol className="border-t border-[var(--line)]">
            {roadmapMilestones.map((item) => (
              <li
                key={item.year}
                className="group grid grid-cols-[72px_1fr] items-baseline gap-5 border-b border-[var(--line)] py-5 transition sm:grid-cols-[96px_1fr] sm:gap-8 sm:py-6"
              >
                <span className="font-[family-name:var(--font-display)] text-2xl font-medium text-[var(--bronze)] sm:text-3xl">
                  {item.year}
                </span>
                <span>
                  <span className="block text-base font-semibold text-[var(--charcoal)] transition group-hover:text-[var(--bronze)] sm:text-lg">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted-stone)]">
                    {item.tag}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-8 max-w-3xl text-[11px] leading-6 text-[var(--muted-stone)]">
          Milestones and wording follow the roadmap supplied by the company. They have
          not been independently verified. No founder portrait has been supplied yet,
          so this page uses typography rather than a stock or illustrative portrait.
        </p>
      </Container>
    </Section>
  );
}
