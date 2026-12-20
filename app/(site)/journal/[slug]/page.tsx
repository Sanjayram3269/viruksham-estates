import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { MediaPlaceholder } from "@/components/ui/media-placeholder";
import { JournalCard, formatJournalDate } from "@/components/journal/journal-card";
import { getJournalPosts } from "@/lib/journal/public";
import { ArticleTools } from "@/components/journal/article-tools";

interface JournalDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: JournalDetailPageProps) {
  const { slug } = await params;
  const post = (await getJournalPosts()).find((p) => p.slug === slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  const metadata = pageMetadata(post.title, post.excerpt, `/journal/${slug}`);
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, type: "article" as const, publishedTime: post.publishedAt },
  };
}

export default async function JournalDetailPage({ params }: JournalDetailPageProps) {
  const { slug } = await params;
  const journalPosts = await getJournalPosts();
  const post = journalPosts.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const hasCover = Boolean(post.coverMedia && /^(https?:\/\/|\/[^/])/.test(post.coverMedia));
  const related = journalPosts.filter((other) => other.id !== post.id).slice(0, 3);
  const paragraphs = post.content.split(/\n\n+/).filter(Boolean);

  return (
    <div className="bg-[var(--ivory)]">
      <article>
        <header className="relative overflow-hidden bg-[#14261d] text-[var(--cream)]">
          <div className="architecture-grid-light pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
          <Container className="relative py-16 sm:py-20 lg:py-24">
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 transition hover:text-[var(--champagne)]"
            >
              <ArrowLeft size={14} /> Back to the Journal
            </Link>
            <div className="mt-10 max-w-4xl">
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="rounded-full border border-[var(--champagne)]/50 px-3.5 py-1.5 text-[var(--champagne)]">
                  {post.category}
                </span>
                <span className="text-white/55">{formatJournalDate(post.publishedAt)}</span>
              </div>
              <h1 className="display-serif mt-6 text-[clamp(2.6rem,5.4vw,4.75rem)] leading-[0.98] text-[var(--cream)]">
                {post.title}
              </h1>
              <p className="mt-6 text-sm text-white/65">
                By <span className="font-semibold text-white">{post.author.name}</span>
                {post.author.role ? ` · ${post.author.role}` : ""}
              </p>
            </div>
          </Container>
        </header>

        <Container className="py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-4xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--sand)]">
              {hasCover ? (
                <Image
                  src={post.coverMedia!}
                  alt={`Cover image for ${post.title}`}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 900px"
                  className="object-cover object-center"
                  priority
                />
              ) : (
                <MediaPlaceholder label={`${post.title} · article image to be added`} className="h-full" />
              )}
            </div>

            <div className="mx-auto mt-12 max-w-3xl">
              <p className="display-serif border-l-2 border-[var(--bronze)] pl-6 text-2xl leading-snug text-[var(--charcoal)] sm:text-[1.9rem]">
                {post.excerpt}
              </p>
              <div className="mt-10 space-y-6 text-[16.5px] leading-9 text-[#3d3b34]">
                {paragraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-wrap">
                    {paragraph}
                  </p>
                ))}
              </div>
              <div className="mt-10 border-t border-[var(--line)] pt-8">
                <ArticleTools title={post.title} />
              </div>
            </div>
          </div>
        </Container>
      </article>

      {related.length > 0 && (
        <section className="border-t border-[var(--line)] bg-[var(--cream)] py-16 sm:py-20">
          <Container>
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="editorial-kicker text-[var(--bronze)]">Related stories</p>
                <h2 className="display-serif mt-4 text-3xl text-[var(--charcoal)] sm:text-4xl">
                  Continue reading.
                </h2>
              </div>
            </div>
            <nav aria-label="Related stories" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((other) => (
                <JournalCard key={other.id} post={other} />
              ))}
            </nav>
          </Container>
        </section>
      )}

      <section className="border-t border-[var(--line)] bg-[var(--ivory)] py-12">
        <Container className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="editorial-kicker text-[var(--bronze)]">Keep exploring</p>
            <p className="display-serif mt-3 text-2xl text-[var(--charcoal)] sm:text-3xl">
              Have a question about a development?
            </p>
          </div>
          <Link href="/contact" className="btn-editorial btn-dark w-fit shrink-0">
            Start a conversation <ArrowUpRight size={15} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
