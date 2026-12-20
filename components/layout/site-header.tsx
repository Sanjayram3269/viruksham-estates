"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";

const links = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Our Story", href: "/about" },
  { label: "Founder’s Journey", href: "/founder-journey" },
  { label: "Journal", href: "/journal" },
  { label: "Contact", href: "/contact" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [menu, setMenu] = useState<{ open: boolean; path: string }>({ open: false, path: pathname });
  const reduced = useReducedMotion();
  // A menu opened on one route closes automatically once the route changes.
  const menuOpen = menu.open && menu.path === pathname;
  const setMenuOpen = (open: boolean) => setMenu({ open, path: pathname });

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu({ open: false, path: pathname });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, pathname]);

  return (
    <header className="site-header sticky top-0 z-50 border-b border-[var(--line)]/80 bg-[var(--ivory)]/92 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">
        <BrandMark />
        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className="nav-link"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 xl:flex">
          <Link
            href="/contact"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--charcoal)] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--cream)] transition hover:-translate-y-0.5 hover:bg-[var(--bronze)]"
          >
            Start an enquiry <ArrowUpRight size={14} />
          </Link>
        </div>
        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] text-[var(--charcoal)] transition hover:border-[var(--bronze)] hover:text-[var(--bronze)] lg:hidden"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            key="mobile-nav"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-[var(--line)] bg-[var(--ivory)] lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="mx-auto flex max-w-[1400px] flex-col px-5 pb-6 pt-2 sm:px-8">
              {links.map((link, index) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  className="flex items-center justify-between border-b border-[var(--line)] py-4 text-[15px] text-[var(--charcoal)]"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-[10px] font-semibold tracking-[0.15em] text-[var(--bronze)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {link.label}
                  </span>
                  <ArrowUpRight size={15} className="text-[var(--bronze)]" />
                </Link>
              ))}
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--charcoal)] px-5 py-3.5 text-sm font-semibold text-[var(--cream)]"
              >
                Start an enquiry <ArrowUpRight size={15} />
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
