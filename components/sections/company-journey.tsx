import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { roadmapMilestones } from "@/lib/company";

const featuredYears = ["1994", "2009", "2019"];

export function CompanyJourney() {
  const selected = roadmapMilestones.filter((item) => featuredYears.includes(item.year));

  return (
    <Section className="bg-[var(--ivory)] py-20 sm:py-28">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[.78fr_1.22fr] lg:gap-20">
          <div className="self-start">
            <p className="editorial-kicker text-[var(--bronze)]">Milestones</p>
            <h2 className="display-serif type-title mt-6 text-[var(--charcoal)]">
              Chapters that shaped <em className="text-[var(--bronze)]">the work.</em>
            </h2>
            <p className="type-lead mt-6 max-w-md text-[var(--muted-stone)]">
              A few milestones from the founder’s roadmap that sit behind the
              Viruksham Estates story. The full timeline records every chapter with
              source notes.
            </p>
            <Link href="/founder-journey" className="btn-editorial btn-dark mt-8">
              View the full roadmap <ArrowUpRight size={16} />
            </Link>
          </div>

          <ol className="relative border-l border-[var(--line)] pl-7 sm:pl-10">
            {selected.map((item) => (
              <li key={item.year} className="relative pb-12 last:pb-0">
                <span className="absolute -left-[37px] top-2 h-2.5 w-2.5 rounded-full border border-[var(--bronze)] bg-[var(--ivory)] sm:-left-[49px]" aria-hidden="true" />
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--bronze)]">
                  {item.year} · {item.tag}
                </p>
                <h3 className="display-serif mt-2 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-2xl text-[15px] leading-8 text-[var(--muted-stone)]">
                  {item.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-10 max-w-3xl text-[11px] leading-6 text-[var(--muted-stone)]">
          Milestones and wording follow the roadmap supplied by the company. They have
          not been independently verified. Other company facts, such as project
          locations, come directly from the supplied asset names and brochures.
        </p>
      </Container>
    </Section>
  );
}
