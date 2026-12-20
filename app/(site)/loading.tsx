import { Container } from "@/components/ui/container";

export default function SiteLoading() {
  return (
    <div className="min-h-[60vh] bg-[var(--ivory)]" role="status" aria-live="polite" aria-label="Loading page">
      <Container className="py-20">
        <div className="h-3 w-28 animate-pulse rounded-full bg-[var(--stone)]" />
        <div className="mt-6 h-14 w-3/4 max-w-2xl animate-pulse rounded-xl bg-[var(--stone)]" />
        <div className="mt-4 h-14 w-1/2 max-w-lg animate-pulse rounded-xl bg-[var(--stone)]" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="h-64 animate-pulse rounded-[1.4rem] bg-[var(--sand)]" />
          <div className="h-64 animate-pulse rounded-[1.4rem] bg-[var(--sand)]" />
          <div className="h-64 animate-pulse rounded-[1.4rem] bg-[var(--sand)]" />
        </div>
        <span className="sr-only">Loading…</span>
      </Container>
    </div>
  );
}
