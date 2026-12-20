import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <div className="relative flex min-h-[70vh] items-center overflow-hidden bg-[#14261d] py-16 text-center text-[var(--cream)]">
      <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <Container className="relative max-w-xl">
        <p className="editorial-kicker justify-center text-[var(--champagne)]">404 · Page not found</p>
        <h1 className="display-serif mt-6 text-5xl leading-tight sm:text-6xl">
          This space is not <em className="text-[var(--champagne)]">on the plan.</em>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-white/65">
          The page or resource you are looking for does not exist or has been
          relocated. Explore the portfolio or return home.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-editorial btn-light">
            Return home <ArrowUpRight size={15} />
          </Link>
          <Link href="/projects" className="btn-editorial btn-outline-light">
            Explore projects <ArrowUpRight size={15} />
          </Link>
        </div>
      </Container>
    </div>
  );
}
