import Image from "next/image";
import React from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, MessageCircle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { FilmPlayer } from "@/components/media/film-player";
import { getPublishedProjects } from "@/lib/projects/public";
import { mapUrl, officeAddress } from "@/lib/company";
import { companyFilms, getAsset } from "@/lib/media/manifest";

export async function ContactSection() {
  let projects: { slug: string; title: string }[] = [];
  try {
    const { data } = await getPublishedProjects();
    projects = (data ?? []).map((project) => ({ slug: project.slug, title: project.title }));
  } catch {
    projects = [];
  }
  const photo = getAsset("launch-photo-4");
  const officeFilm = companyFilms.find((film) => film.id === "office-film")!;

  return (
    <div className="bg-[var(--ivory)]">
      <section className="relative isolate overflow-hidden bg-[#14261d] text-[var(--cream)]">
        <div className="architecture-grid-light absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-[.95fr_1.05fr] lg:items-end lg:py-28">
          <div className="max-w-2xl">
            <p className="editorial-kicker text-[var(--champagne)]">Get in touch</p>
            <h1 className="display-serif mt-6 text-[clamp(2.9rem,5.8vw,5.3rem)] leading-[0.95] text-[var(--cream)]">
              The first step is a <em className="text-[var(--champagne)]">conversation.</em>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-white/70 sm:text-lg">
              Tell us what you are looking for. Whether it is a future home, a site
              visit or a conversation about our work, we will help you find the right
              next step.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#enquiry-form" className="btn-editorial btn-light">
                Start an enquiry <ArrowUpRight size={15} />
              </a>
              <a href={mapUrl} target="_blank" rel="noreferrer" className="btn-editorial btn-outline-light">
                Get directions <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
            <div className="absolute -right-3 -top-3 h-full w-full rounded-[1.5rem] border border-[var(--champagne)]/35" aria-hidden="true" />
            <div className="relative aspect-[16/11] overflow-hidden rounded-[1.5rem] bg-[var(--stone)]">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover object-center"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c130e]/65 via-transparent to-transparent" />
              <span className="absolute bottom-4 right-4 rounded-full border border-white/25 bg-[#10140f]/55 px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.17em] text-white backdrop-blur-md">
                Documentary photograph · Site launch
              </span>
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
                <h2 className="display-serif mt-5 text-4xl leading-tight text-[var(--charcoal)]">
                  Make it a good beginning.
                </h2>
                <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">
                  Send a note with the details that matter to you. Our team can follow
                  up using your preferred contact method.
                </p>
              </div>

              <div className="border-y border-[var(--line)]">
                <div className="flex gap-4 border-b border-[var(--line)] py-6">
                  <MapPin size={19} strokeWidth={1.5} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div className="min-w-0">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--charcoal)]">Office</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">{officeAddress}</p>
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex min-h-10 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--charcoal)] underline decoration-[var(--bronze)] underline-offset-4 transition-colors hover:text-[var(--bronze)]"
                    >
                      Get directions <ArrowUpRight size={14} />
                    </a>
                  </div>
                </div>
                <div className="flex gap-4 border-b border-[var(--line)] py-6">
                  <MessageCircle size={19} strokeWidth={1.5} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--charcoal)]">Prefer a message?</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">
                      Select email, phone or WhatsApp as your preferred contact method
                      in the enquiry form.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4 py-6">
                  <Mail size={19} strokeWidth={1.5} className="mt-1 shrink-0 text-[var(--bronze)]" />
                  <div>
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--charcoal)]">Enquiries</h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted-stone)]">
                      All enquiries are received through the form on this page, so your
                      details reach the right person.
                    </p>
                  </div>
                </div>
              </div>
              <Link
                href="/projects"
                className="inline-flex min-h-10 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--charcoal)] transition-colors hover:text-[var(--bronze)]"
              >
                Explore projects first <ArrowUpRight size={14} />
              </Link>
            </aside>

            <div id="enquiry-form" className="scroll-mt-28 rounded-[1.5rem] border border-[var(--line)] bg-[var(--cream)] p-6 shadow-[0_26px_70px_rgba(34,37,34,.07)] sm:p-9 lg:col-span-8 lg:p-12">
              <div className="mb-8 flex items-start justify-between gap-4 border-b border-[var(--line)] pb-7">
                <div>
                  <p className="editorial-kicker text-[var(--bronze)]">Your enquiry</p>
                  <h2 className="display-serif mt-3 text-3xl text-[var(--charcoal)] sm:text-4xl">
                    Tell us a little more.
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted-stone)]">
                    Fields marked required help us respond to your request.
                  </p>
                </div>
                <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[var(--bronze)] sm:grid">
                  <Mail size={19} strokeWidth={1.5} />
                </span>
              </div>
              <EnquiryForm projects={projects} />
            </div>
          </div>
        </Container>
      </Section>

      <section className="relative overflow-hidden bg-[#141813] py-16 text-[var(--cream)] sm:py-20">
        <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <Container className="relative grid gap-8 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
          <div>
            <p className="editorial-kicker text-[var(--champagne)]">Inside the office</p>
            <h2 className="display-serif mt-5 text-4xl leading-tight sm:text-5xl">
              A look inside <em className="text-[var(--champagne)]">Viruksham.</em>
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-8 text-white/65">
              Watch the company office film before you visit, or reach out through
              the enquiry form and the team will respond using your preferred
              contact method.
            </p>
            <p className="mt-6 flex items-start gap-3 text-sm leading-7 text-white/60">
              <MapPin size={16} className="mt-1 shrink-0 text-[var(--champagne)]" />
              {officeAddress}
            </p>
          </div>
          <FilmPlayer film={officeFilm} />
        </Container>
      </section>
    </div>
  );
}
