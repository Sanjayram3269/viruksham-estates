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
      <SiteHeader />
      <main className="flex-1"><SiteMotion>{children}</SiteMotion></main>
      <SiteFooter />
    </div>
  );
}
