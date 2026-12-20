import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/sections/hero";
import { BrandIntroduction } from "@/components/sections/brand-introduction";
import { FeaturedWorks } from "@/components/sections/featured-works";
import { WhyViruksham } from "@/components/sections/why-viruksham";
import { CompanyInMotion } from "@/components/sections/company-in-motion";
import { FounderStory } from "@/components/sections/founder-story";
import { Credibility } from "@/components/sections/credibility";
import { JournalPreview } from "@/components/sections/journal-preview";
import { FinalCta } from "@/components/sections/final-cta";

export const metadata = pageMetadata(
  "Viruksham Estates | Your Trust, Our Commitment",
  "Considered residential, plotted and commercial spaces by Viruksham Estates — explore the company work archive and speak directly with the team.",
  "/"
);

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandIntroduction />
      <FeaturedWorks />
      <WhyViruksham />
      <CompanyInMotion />
      <FounderStory />
      <Credibility />
      <JournalPreview />
      <FinalCta />
    </>
  );
}
