import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteMotion } from "@/components/experience/site-motion";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-full focus:bg-[var(--charcoal)] focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-[var(--cream)]"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1"><SiteMotion>{children}</SiteMotion></main>
      <SiteFooter />
    </div>
  );
}
