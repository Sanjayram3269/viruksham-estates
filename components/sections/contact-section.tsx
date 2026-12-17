import Image from "next/image";
import React from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, Mail, MapPin, MessageCircle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { getPublishedProjects } from "@/lib/projects/public";

const officeAddress = "10, Gandhi St, State Bank Of India Colony, Chitlapakkam, Tambaram, Tamil Nadu 600064";
const mapUrl = "https://www.google.com/maps/search/?api=1&query=10%2C%20Gandhi%20St%2C%20State%20Bank%20Of%20India%20Colony%2C%20Chitlapakkam%2C%20Tambaram%2C%20Tamil%20Nadu%20600064";

export async function ContactSection() {
  const { data: projects } = await getPublishedProjects();
  return (
    <div className="bg-[var(--ivory)]">
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-[var(--charcoal)] text-[var(--ivory)]">
        <div className="architecture-grid absolute inset-0 -z-10 opacity-[0.12]" aria-hidden="true" />
        <Container className="grid gap-12 py-20 sm:py-24 lg:grid-cols-[.9fr_1.1fr] lg:items-end lg:py-28">
          <div className="max-w-2xl">
            <Eyebrow className="text-[var(--champagne)]">Get in touch</Eyebrow>
            <h1 className="display-serif mt-7 text-5xl leading-[.98] text-[var(--ivory)] sm:text-6xl lg:text-[5.2rem]">The first step is a <span className="italic text-[var(--champagne)]">conversation.</span></h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-white/65 sm:text-lg">Tell us what you are looking for. Whether it is a future home, a site visit or a conversation about our work, we will help you find the right next step.</p>
          </div>
          <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
            <div className="absolute -right-3 -top-3 h-full w-full border border-[var(--bronze)]/70" aria-hidden="true" />
            <div className="relative aspect-[16/10] overflow-hidden bg-[var(--stone)]">
              <Image width={1400} height={1000} sizes="(max-width: 1024px) 100vw, 48vw" src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85" alt="Contemporary residential architecture and landscaped outdoor space" className="h-full w-full object-cover" priority />
              <span className="absolute bottom-4 right-4 bg-[var(--charcoal)]/85 px-3 py-2 text-[9px] font-semibold uppercase tracking-[.18em] text-white/80">Illustrative imagery</span>
            </div>
          </div>
        </Container>
      </section>

      <Section className="bg-[var(--ivory)] py-16 sm:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <aside className="space-y-9 lg:col-span-4">
              <div>
                <p className="editorial-kicker text-[var(--bronze)]">We’re here to help</p>
                <h2 className="display-serif mt-5 text-4xl leading-tight text-[var(--charcoal)]">Make it a good beginning.</h2>
                <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">Send a note with the details that matter to you. Our team can follow up using your preferred contact method.</p>
              </div>

              <div className="border-y border-[var(--soft-border)]">
                <div className="flex gap-4 border-b border-[var(--soft-border)] py-6">
                  <MapPin size={19} strokeWidth={1.4} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div className="min-w-0">
                    <h3 className="editorial-kicker text-[var(--charcoal)]">Office</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">{officeAddress}</p>
                    <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-[var(--charcoal)] underline decoration-[var(--bronze)] underline-offset-4 transition-colors hover:text-[var(--bronze)]">Get directions <ArrowUpRight size={14} /></a>
                  </div>
                </div>
                <div className="flex gap-4 border-b border-[var(--soft-border)] py-6">
                  <Clock3 size={19} strokeWidth={1.4} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div><h3 className="editorial-kicker text-[var(--charcoal)]">Hours</h3><p className="mt-2 text-sm text-[var(--muted-stone)]">Monday – Saturday</p><p className="mt-1 text-xs text-[var(--muted-stone)]">9:00 AM – 6:00 PM IST</p></div>
                </div>
                <div className="flex gap-4 py-6">
                  <MessageCircle size={19} strokeWidth={1.4} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div><h3 className="editorial-kicker text-[var(--charcoal)]">Prefer a message?</h3><p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">Select WhatsApp or phone as your preferred contact method in the enquiry form.</p></div>
                </div>
              </div>
              <Link href="/projects" className="inline-flex min-h-10 items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-[var(--charcoal)] transition-colors hover:text-[var(--bronze)]">Explore projects first <ArrowUpRight size={14} /></Link>
            </aside>

            <div className="border border-[var(--soft-border)] bg-white p-6 shadow-[0_24px_70px_rgba(34,37,34,.07)] sm:p-9 lg:col-span-8 lg:p-12">
              <div className="mb-8 flex items-start justify-between gap-4 border-b border-[var(--soft-border)] pb-7">
                <div>
                  <p className="editorial-kicker text-[var(--bronze)]">Your enquiry</p>
                  <h2 className="display-serif mt-3 text-3xl text-[var(--charcoal)] sm:text-4xl">Tell us a little more.</h2>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted-stone)]">Fields marked required help us respond to your request.</p>
                </div>
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center border border-[var(--soft-border)] text-[var(--bronze)] sm:flex"><Mail size={19} strokeWidth={1.4} /></span>
              </div>
              <EnquiryForm projects={(projects || []).map(project => ({ title: project.title, slug: project.slug }))} />
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
