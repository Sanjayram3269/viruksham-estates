import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, House, Leaf, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { ProjectCard } from "@/components/projects/project-card";
import { getPublishedProjects } from "@/lib/projects/public";


export async function FeaturedProjects() {
  const { data } = await getPublishedProjects();
  const projects = (data ?? []).slice(0,3);

  return (
    <Section className="relative overflow-hidden bg-[#f0ebe1]">
      <Container className="space-y-11 sm:space-y-14">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-9 bg-[var(--bronze)]" />
              <span className="editorial-kicker text-[#69685f]">A considered collection</span>
            </div>
            <h2 className="display-serif text-4xl leading-[1.02] text-[#343b32] sm:text-5xl lg:text-6xl">Places with a <span className="italic text-[var(--bronze)]">point of view.</span></h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#69685f] sm:text-base">Discover spaces shaped with care — from thoughtfully planned homes to places that bring people together.</p>
          </div>
          <Link href="/projects" className="group inline-flex w-fit items-center gap-3 border-b border-[var(--bronze)]/70 pb-2 text-xs font-bold uppercase tracking-[.14em] text-[#343b32]">
            Explore all projects <ArrowRight size={15} className="transition group-hover:translate-x-1" />
          </Link>
        </div>

        {projects.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {projects.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} featured={index === 0} className={index === 0 ? "md:col-span-2 lg:col-span-1" : ""} />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { number: "01", title: "Homes with intention", text: "Residential spaces designed around the rhythms of everyday life.", icon: House, tone: "from-[#d8d7c7] to-[#b2c0ae]", label: "RESIDENTIAL COLLECTION", image: "/viruksham-asset/Construction%20Site%20Photos/Varun%20House%20%40%20Chitlapakkam.png" },
              { number: "02", title: "Room to grow", text: "Land and plotted development concepts with a long view.", icon: Compass, tone: "from-[#d8cdb6] to-[#a9b49a]", label: "LAND & PLOTS", image: "/viruksham-asset/Construction%20Site%20Photos/Madambakkam.png" },
              { number: "03", title: "Places that connect", text: "Spaces that bring people, work and neighbourhoods together.", icon: Leaf, tone: "from-[#d4d5ca] to-[#9ba99d]", label: "COMMERCIAL & COMMUNITY", image: "/viruksham-asset/Construction%20Site%20Photos/Commercial%20Complex%20%40%20Chitlapakkam.jpeg" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.number} className="lift-card group overflow-hidden rounded-[1.35rem] border border-[#d9d1c4] bg-[#f4f1ea]">
                  <div className={`architecture-grid relative flex aspect-[5/4] items-end overflow-hidden bg-gradient-to-br ${item.tone} bg-cover bg-center p-5 sm:p-6`} style={{ backgroundImage: `linear-gradient(180deg, rgba(15,42,28,.08), rgba(15,42,28,.46)), url(${item.image})` }}>
                    <span className="relative z-10 rounded-full border border-white/70 bg-[#f4f1ea]/80 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.17em] text-[#343b32] backdrop-blur-md">{item.label}</span>
                    <span className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/50 text-[#343b32] backdrop-blur-sm transition duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"><Icon size={18} /></span>
                    <span className="absolute left-5 top-5 text-[10px] font-semibold tracking-[.2em] text-[#343b32]/60">{item.number}</span>
                  </div>
                  <div className="p-5 sm:p-6">
                    <h3 className="display-serif text-2xl text-[#343b32]">{item.title}</h3>
                    <p className="mt-3 min-h-[48px] text-sm leading-6 text-[#69685f]">{item.text}</p>
                    <div className="mt-6 flex items-center justify-between border-t border-[#d9d2c6] pt-4">
                      <span className="text-[10px] uppercase tracking-[.15em] text-[#69685f]">Portfolio preview</span>
                      <Link href="/projects" aria-label={`Explore ${item.title}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#cfc6b8] text-[#343b32] transition hover:border-[var(--bronze)] hover:bg-[var(--bronze)] hover:text-white"><ArrowUpRight size={15} /></Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <div className="flex flex-col items-start gap-4 border-t border-[#d9d2c6] pt-6 text-xs text-[#69685f] sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2"><Sparkles size={14} className="text-[var(--bronze)]" /> Company-supplied project photographs and architectural visuals.</p>
          <Link href="/contact" className="font-semibold text-[#343b32] underline decoration-[var(--bronze)]/60 underline-offset-4 transition hover:text-[var(--bronze)]">Ask about upcoming projects</Link>
        </div>
      </Container>
    </Section>
  );
}
