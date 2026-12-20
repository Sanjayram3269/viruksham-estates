import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { JournalCard } from "@/components/journal/journal-card";
import { getJournalPosts } from "@/lib/journal/public";

export async function JournalPreview() {
  const journalPosts = (await getJournalPosts()).slice(0, 3);

  return (
    <Section className="border-t border-[var(--line)] bg-[var(--cream)]">
      <Container>
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--line)] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="editorial-kicker text-[var(--bronze)]">Perspectives</p>
            <h2 className="display-serif type-title mt-5 text-[var(--charcoal)]">
              The Viruksham <em className="text-[var(--bronze)]">Journal.</em>
            </h2>
            <p className="type-lead mt-5 max-w-xl text-[var(--muted-stone)]">
              Insights on real estate development, architecture and the life of a
              place.
            </p>
          </div>
          <Link
            href="/journal"
            className="group inline-flex w-fit items-center gap-3 border-b border-[var(--bronze)]/70 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--charcoal)] transition hover:text-[var(--bronze)]"
          >
            Visit the journal <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </div>

        {journalPosts.length === 0 ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
            <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--sand)] p-8 sm:p-11">
              <span className="pointer-events-none absolute -right-9 -top-12 font-[family-name:var(--font-display)] text-[15rem] leading-none text-[var(--charcoal)]/[0.05]" aria-hidden="true">
                V
              </span>
              <span className="relative grid h-12 w-12 place-items-center rounded-full border border-[var(--bronze)]/40 text-[var(--bronze)]">
                <BookOpen size={20} />
              </span>
              <div className="relative max-w-lg">
                <p className="editorial-kicker text-[var(--bronze)]">First edition · in preparation</p>
                <h3 className="display-serif mt-4 text-3xl leading-tight text-[var(--charcoal)] sm:text-4xl">
                  Good places begin with good questions.
                </h3>
                <p className="mt-4 text-sm leading-7 text-[var(--muted-stone)]">
                  The first stories are being prepared. When they are ready, they
                  will appear here from our editorial desk.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/founder-journey" className="btn-editorial btn-dark">
                    Read the founder’s roadmap <ArrowUpRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--muted-stone)]">
                Themes in preparation
              </p>
              <ul className="mt-5 border-t border-[var(--line)]">
                {[
                  {
                    n: "01",
                    title: "Reading a place before reading a plan",
                    text: "A future conversation about context, access and the qualities that make a location work.",
                  },
                  {
                    n: "02",
                    title: "The everyday life of a well-made space",
                    text: "A future story about light, movement and the details that make a space feel considered.",
                  },
                ].map((item) => (
                  <li key={item.n} className="grid grid-cols-[44px_1fr] gap-4 border-b border-[var(--line)] py-6">
                    <span className="display-serif text-2xl text-[var(--bronze)]">{item.n}</span>
                    <div>
                      <p className="display-serif text-2xl leading-snug text-[var(--charcoal)]">{item.title}</p>
                      <p className="mt-2 text-sm leading-7 text-[var(--muted-stone)]">{item.text}</p>
                      <p className="mt-3 text-[9.5px] font-bold uppercase tracking-[0.18em] text-[var(--bronze)]">
                        Editorial concept · not yet published
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {journalPosts.map((post, index) => (
              <JournalCard
                key={post.id}
                post={post}
                featured={index === 0}
                className={index === 0 ? "md:col-span-2 lg:col-span-1" : ""}
              />
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
