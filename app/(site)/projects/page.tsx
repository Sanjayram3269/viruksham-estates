import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import { ArrowUpRight, Building2, Compass, Layers3 } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { PublishedProjectGrid } from "@/components/projects/published-project-grid";
import { CompanyMediaShowcase } from "@/components/projects/company-media-showcase";
import { createClient } from "@/lib/supabase/server";
import { getAsset } from "@/lib/media/manifest";

export const metadata = pageMetadata(
  "Our Projects | Viruksham Estates",
  "Explore the Viruksham Estates company work archive and published residential, plotted and commercial developments.",
  "/projects"
);

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  const projects = data ?? [];
  const heroAsset = getAsset("commercial-complex-chitlapakkam");

  return (
    <div className="min-h-screen bg-[var(--ivory)]">
      <section className="relative isolate overflow-hidden bg-[#14261d] text-[var(--cream)]">
        <Image
          src={heroAsset.src}
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#14261d] via-[#14261d]/90 to-[#14261d]/55" aria-hidden="true" />
        <div className="architecture-grid-light pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-12 -top-20 h-[360px] w-[360px] rounded-full border border-white/10" aria-hidden="true" />
        <Container className="relative grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_.7fr] lg:items-end lg:py-28">
          <div>
            <p className="editorial-kicker text-[var(--champagne)]">The portfolio</p>
            <h1 className="display-serif mt-6 max-w-3xl text-[clamp(3rem,6.4vw,5.75rem)] leading-[0.94] text-[var(--cream)]">
              Spaces shaped by <em className="text-[var(--champagne)]">intention.</em>
            </h1>
            <p className="mt-7 max-w-xl text-[15px] leading-8 text-white/65 sm:text-base">
              Every development begins with a simple question: how should this place
              make life feel? Explore the company work archive and the projects
              currently published by our team.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 border-t border-white/20 pt-6 lg:ml-auto lg:w-full lg:max-w-md">
            <div>
              <Building2 size={19} className="mb-3 text-[var(--champagne)]" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">Residential</p>
            </div>
            <div>
              <Compass size={19} className="mb-3 text-[var(--champagne)]" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">Land &amp; plots</p>
            </div>
            <div>
              <Layers3 size={19} className="mb-3 text-[var(--champagne)]" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">Commercial</p>
            </div>
          </div>
        </Container>
      </section>

      {projects.length > 0 ? (
        <section className="border-b border-[var(--line)] bg-[var(--ivory)]">
          <Container className="py-14 sm:py-18 lg:py-20">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="editorial-kicker text-[var(--bronze)]">Published developments</p>
                <h2 className="display-serif mt-4 text-4xl text-[var(--charcoal)] sm:text-5xl">
                  Find your next place.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-7 text-[var(--muted-stone)]">
                Browse the projects currently published by our team. Each listing
                includes the details available at this stage.
              </p>
            </div>
            <PublishedProjectGrid projects={projects} />
          </Container>
        </section>
      ) : (
        <section className="border-b border-[var(--line)] bg-[var(--ivory)]">
          <Container className="flex flex-col gap-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">
            <div>
              <p className="editorial-kicker text-[var(--bronze)]">
                {error ? "Published listings" : "New developments"}
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted-stone)]">
                {error
                  ? "The published project listings could not be loaded just now. The company work archive below is available, and our team can confirm current project details directly."
                  : "New published project listings are being prepared. In the meantime, explore the company work archive below or speak with our team."}
              </p>
            </div>
            <Link href="/contact" className="btn-editorial btn-outline w-fit shrink-0">
              Talk to our team <ArrowUpRight size={15} />
            </Link>
          </Container>
        </section>
      )}

      <CompanyMediaShowcase />

      <section className="border-t border-[var(--line)] bg-[var(--cream)]">
        <Container className="flex flex-col gap-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:py-14">
          <div>
            <p className="editorial-kicker text-[var(--bronze)]">Need a little guidance?</p>
            <h2 className="display-serif mt-3 text-3xl text-[var(--charcoal)] sm:text-4xl">
              Let’s find the right fit.
            </h2>
          </div>
          <Link href="/contact" className="btn-editorial btn-dark w-fit shrink-0">
            Talk to our team <ArrowUpRight size={15} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
