import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { WorkCard } from "@/components/projects/work-card";
import { workProjects } from "@/lib/media/manifest";

const featuredOrder = [
  "commercial-complex-chitlapakkam",
  "gopal-house-east-tambaram",
  "madambakkam",
  "sathish-house-chitlapakkam",
];

export function FeaturedWorks() {
  const works = featuredOrder
    .map((slug) => workProjects.find((work) => work.slug === slug))
    .filter((work): work is NonNullable<typeof work> => Boolean(work));

  return (
    <Section className="relative overflow-hidden bg-[var(--cream)]">
      <Container>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="editorial-kicker text-[var(--bronze)]">A considered collection</p>
            <h2 className="display-serif type-title mt-5 text-[var(--charcoal)]">
              Places with a <em className="text-[var(--bronze)]">point of view.</em>
            </h2>
            <p className="type-lead mt-5 max-w-xl text-[var(--muted-stone)]">
              Real work from the company archive — six residences and a commercial
              complex across Chitlapakkam, East Tambaram, Madambakkam and
              Iyyappanthangal.
            </p>
          </div>
          <Link
            href="/projects"
            className="group inline-flex w-fit items-center gap-3 border-b border-[var(--bronze)]/70 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
          >
            Explore all projects <ArrowRight size={15} className="transition group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {works.map((work, index) => {
            if (index === 0) {
              return (
                <WorkCard
                  key={work.id}
                  work={work}
                  featured
                  className="md:col-span-2 lg:col-span-7"
                />
              );
            }
            if (index === 1) {
              return (
                <WorkCard
                  key={work.id}
                  work={work}
                  className="md:col-span-1 lg:col-span-5"
                />
              );
            }
            return (
              <WorkCard
                key={work.id}
                work={work}
                className="md:col-span-1 lg:col-span-6"
              />
            );
          })}
        </div>

        <div className="mt-8 flex flex-col items-start gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted-stone)] sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <MapPin size={14} className="text-[var(--bronze)]" />
            Company-supplied architectural visualisations, presented as design visuals.
          </p>
          <Link
            href="/contact"
            className="font-semibold text-[var(--charcoal)] underline decoration-[var(--bronze)]/60 underline-offset-4 transition hover:text-[var(--bronze)]"
          >
            Ask about a project
          </Link>
        </div>
      </Container>
    </Section>
  );
}
