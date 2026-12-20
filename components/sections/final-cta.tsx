import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Container } from "@/components/ui/container";
import { officeAddress, mapUrl } from "@/lib/company";

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-[#14261d] py-20 text-[var(--cream)] sm:py-28 lg:py-32">
      <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 top-1/2 h-[440px] w-[440px] -translate-y-1/2 rounded-full border border-[var(--champagne)]/15" aria-hidden="true" />
      <Container className="relative">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <p className="editorial-kicker text-[var(--champagne)]">Start a conversation</p>
            <h2 className="display-serif mt-6 text-[clamp(2.6rem,5.4vw,5rem)] leading-[0.98] text-[var(--cream)]">
              Ready to discover <em className="text-[var(--champagne)]">your next space?</em>
            </h2>
            <p className="mt-6 max-w-xl text-[15px] leading-8 text-white/70 sm:text-base">
              Connect with the Viruksham Estates team to discuss projects, a site
              visit, or a question about the work in our archive.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="btn-editorial btn-light">
                Get in touch <ArrowUpRight size={16} />
              </Link>
              <Link href="/projects" className="btn-editorial btn-outline-light">
                Explore projects <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-7 backdrop-blur-md sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--champagne)]">
              Visit or contact
            </p>
            <p className="mt-4 flex items-start gap-3 text-sm leading-7 text-white/80">
              <MapPin size={17} className="mt-1 shrink-0 text-[var(--champagne)]" />
              {officeAddress}
            </p>
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 border-b border-[var(--champagne)] pb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--champagne)] transition hover:text-white"
            >
              Get directions <ArrowUpRight size={14} />
            </a>
            <p className="mt-5 border-t border-white/12 pt-4 text-xs leading-6 text-white/50">
              Enquiries are received through the form. We will respond using your
              preferred contact method.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
