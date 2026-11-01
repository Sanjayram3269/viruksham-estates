import Image from "next/image";
import React from "react";
import Link from "next/link";
import { ArrowUpRight, Compass, Leaf } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Eyebrow } from "@/components/ui/eyebrow";

export function AboutStory() {
  return (
    <div className="bg-[#f8f9f2]">
      <Section className="relative overflow-hidden bg-[#174f35] text-[#f8f9f2]">
        <div className="absolute inset-0 architecture-grid opacity-[0.07]" aria-hidden="true" />
        <Container className="relative grid gap-10 lg:grid-cols-[1fr_.7fr] lg:items-end">
          <div><Eyebrow className="text-[#d7f29b]">Our philosophy</Eyebrow><h1 className="display-serif mt-6 max-w-4xl text-4xl leading-[1.02] text-[#f8f9f2] sm:text-5xl lg:text-7xl">Building spaces rooted in <span className="italic text-[#d7f29b]">trust, permanence</span> and clarity.</h1><p className="mt-7 max-w-xl text-base leading-8 text-white/85 sm:text-lg">We believe the right space does more than meet a need. It creates room for belonging, possibility and a stronger connection to place.</p><Link href="/founder-journey" className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-bold text-white transition hover:border-[#d7f29b] hover:bg-white/10">Explore the founder’s journey <ArrowUpRight size={16} /></Link></div>
          <div className="relative mx-auto w-full max-w-lg lg:ml-auto"><div className="absolute -right-3 -top-3 h-full w-full border border-[#a8cf24]/60" /><div className="relative aspect-[4/4.2] overflow-hidden"><Image width={1400} height={1000} sizes="(max-width: 768px) 100vw, 50vw" src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85" alt="Warm, carefully considered contemporary living space" className="h-full w-full object-cover" loading="lazy" /><span className="absolute bottom-3 right-3 bg-[#182320]/85 px-3 py-1.5 text-[10px] text-white">Illustrative imagery</span></div></div>
        </Container>
      </Section>
      <Section className="bg-[#f8f9f2]">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[.55fr_1fr] lg:gap-20">
            <div><p className="editorial-kicker text-[#246b37]">A point of view</p><p className="display-serif mt-4 text-3xl leading-tight text-[#174f35]">Real estate is ultimately about people, not just property.</p></div>
            <div className="space-y-5 text-sm leading-7 text-[#596b5d] sm:text-base">
              <p>Viruksham Estates approaches development with a long-term view of how spaces are planned, experienced and cared for. We value clarity in the process and thoughtful decisions in the details.</p>
              <p>From residential possibilities to carefully considered land and commercial spaces, our focus is on helping people make informed choices with confidence. As our portfolio grows, we will share project-specific details and the people behind the work here.</p>
              <div className="grid gap-4 border-t border-[#dce7d5] pt-6 sm:grid-cols-2">
                <div className="flex gap-3"><Compass size={18} className="mt-1 shrink-0 text-[#246b37]" /><div><h2 className="text-sm font-semibold text-[#174f35]">Place-led thinking</h2><p className="mt-1 text-xs leading-5">Understand the context before shaping the response.</p></div></div>
                <div className="flex gap-3"><Leaf size={18} className="mt-1 shrink-0 text-[#246b37]" /><div><h2 className="text-sm font-semibold text-[#174f35]">Long-view decisions</h2><p className="mt-1 text-xs leading-5">Consider how a space will serve people over time.</p></div></div>
              </div>
              <Link href="/projects" className="inline-flex items-center gap-2 pt-2 text-xs font-bold text-[#174f35] hover:text-[#246b37]">Explore the portfolio <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
