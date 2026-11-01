import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/sections/hero";
import { BrandIntroduction } from "@/components/sections/brand-introduction";
import { TrustStrip } from "@/components/sections/trust-strip";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { WhyViruksham } from "@/components/sections/why-viruksham";
import { Journey } from "@/components/sections/journey";
import { JournalPreview } from "@/components/sections/journal-preview";
import { FinalCta } from "@/components/sections/final-cta";
import { ArchitecturalShowcase } from "@/components/experience/architectural-showcase";
import { Reveal } from "@/components/experience/reveal";
import { ConsideredStory } from "@/components/experience/considered-story";

export const metadata = pageMetadata("Viruksham Estates | Your Trust, Our Commitment", "Explore published developments and speak directly with Viruksham Estates.", "");

export default function HomePage() {
  return (
    <>
      <Hero />
      <Reveal><BrandIntroduction /></Reveal>
      <TrustStrip />
      <FeaturedProjects />
      <ArchitecturalShowcase />
      <WhyViruksham />
      <ConsideredStory />
      <Reveal><Journey /></Reveal>
      <JournalPreview />
      <FinalCta />
    </>
  );
}
