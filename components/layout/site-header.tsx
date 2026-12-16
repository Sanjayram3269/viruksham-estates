"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";

const links = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Our Story", href: "/about" },
  { label: "Journal", href: "/journal" },
  { label: "Contact", href: "/contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header sticky top-0 z-50 border-b">
      <div className="mx-auto flex h-[78px] max-w-[1440px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">
        <BrandMark />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-5 lg:flex">
          <Link href="/about" className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--muted-strong)] transition hover:text-[var(--bronze-dark)]">
            Our approach
          </Link>
          <Link href="/contact" className="inline-flex items-center gap-3 border border-[var(--graphite)] bg-[var(--graphite)] px-5 py-3 text-xs font-semibold uppercase tracking-[.12em] text-white transition hover:border-[var(--bronze-dark)] hover:bg-[var(--bronze-dark)]">
            Start an enquiry <ArrowUpRight size={15} />
          </Link>
        </div>
        <button type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="inline-flex h-11 w-11 items-center justify-center border border-[var(--border-strong)] text-[var(--graphite)] transition hover:bg-white lg:hidden">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-5 pb-6 pt-3 lg:hidden">
          <nav aria-label="Mobile navigation" className="mx-auto flex max-w-[1440px] flex-col">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="flex items-center justify-between border-b border-[var(--border)] py-4 text-sm font-medium text-[var(--graphite)]">
                {link.label}<ArrowUpRight size={15} />
              </Link>
            ))}
            <Link href="/contact" onClick={() => setMenuOpen(false)} className="mt-4 inline-flex items-center justify-center gap-2 bg-[var(--graphite)] px-5 py-3.5 text-xs font-semibold uppercase tracking-[.12em] text-white">
              Start an enquiry <ArrowUpRight size={15} />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
