import { pageMetadata } from "@/lib/seo";
import React from "react";
import { AboutStory } from "@/components/sections/about-story";
import { CompanyValues } from "@/components/sections/company-values";
import { CompanyJourney } from "@/components/sections/company-journey";
import { AboutGallery } from "@/components/sections/about-gallery";
import { LeadershipPreview } from "@/components/sections/leadership-preview";
import { FinalCta } from "@/components/sections/final-cta";

export const metadata = pageMetadata("About Viruksham Estates", "Our approach to property, considered decisions and customer relationships.", "/about");

export default function AboutPage() {
  return (
    <>
      <AboutStory />
      <CompanyValues />
      <CompanyJourney />
      <AboutGallery />
      <LeadershipPreview />
      <FinalCta />
    </>
  );
}
