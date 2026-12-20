import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JournalPost } from "@/types/journal";
import { MediaPlaceholder } from "@/components/ui/media-placeholder";
import { cn } from "@/lib/utils";

interface JournalCardProps {
  post: JournalPost;
  className?: string;
  featured?: boolean;
}

export function formatJournalDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function JournalCard({ post, className, featured = false }: JournalCardProps) {
  const hasCover = Boolean(post.coverMedia && /^(https?:\/\/|\/[^/])/.test(post.coverMedia));

  return (
    <article
      className={cn(
        "media-card group relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-[var(--line)] bg-[var(--cream)]",
        className
      )}
    >
      <Link
        href={`/journal/${post.slug}`}
        className="relative block overflow-hidden"
      >
        <span className="sr-only">Read {post.title}:{" "}</span>
        <div className={cn("relative overflow-hidden bg-[var(--sand)]", featured ? "aspect-[16/10] sm:aspect-[16/8]" : "aspect-[4/3]")}>
          {hasCover ? (
            <Image
              src={post.coverMedia!}
              alt={`Cover image for ${post.title}`}
              fill
              unoptimized
              sizes={featured ? "(max-width: 1024px) 100vw, 66vw" : "(max-width: 768px) 100vw, 33vw"}
              className="media-image object-cover object-center"
            />
          ) : (
            <MediaPlaceholder label={post.title} variant="detail" className="h-full" />
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[9.5px] font-bold uppercase tracking-[0.18em]">
          <span className="rounded-full border border-[var(--bronze)]/35 px-3 py-1 text-[var(--bronze)]">
            {post.category}
          </span>
          <span className="text-[var(--muted-stone)]">{formatJournalDate(post.publishedAt)}</span>
        </div>

        <h3
          className={cn(
            "display-serif mt-4 leading-tight text-[var(--charcoal)] transition group-hover:text-[var(--bronze)]",
            featured ? "text-3xl sm:text-4xl lg:text-[2.75rem]" : "text-2xl sm:text-[1.8rem]"
          )}
        >
          <Link href={`/journal/${post.slug}`}>{post.title}</Link>
        </h3>

        <p className={cn("mt-3 text-sm leading-7 text-[var(--muted-stone)]", featured ? "line-clamp-3" : "line-clamp-2")}>
          {post.excerpt}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--line)] pt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--charcoal)]">
          <span>By {post.author.name}</span>
          <Link href={`/journal/${post.slug}`} className="inline-flex items-center gap-2 text-[var(--bronze)] transition group-hover:text-[var(--charcoal)]">
            Read article <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
