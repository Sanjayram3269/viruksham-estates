import React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./eyebrow";
import { Button } from "./button";

interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description: string;
  ctaText?: string;
  ctaHref?: string;
  className?: string;
}

export function EmptyState({
  eyebrow,
  title,
  description,
  ctaText,
  ctaHref,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-start overflow-hidden border border-[var(--line)] bg-[var(--cream)] px-7 py-12 sm:px-12 sm:py-16",
        className
      )}
    >
      <span className="pointer-events-none absolute -right-10 -top-16 font-[family-name:var(--font-display)] text-[12rem] leading-none text-[var(--charcoal)]/[0.045]" aria-hidden="true">
        V
      </span>
      {eyebrow && <Eyebrow className="mb-4">{eyebrow}</Eyebrow>}
      <h3 className="display-serif max-w-2xl text-3xl text-[var(--charcoal)] sm:text-4xl">
        {title}
      </h3>
      <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted-stone)] sm:text-base">
        {description}
      </p>
      {ctaText && ctaHref && (
        <div className="mt-7">
          <Button href={ctaHref} variant="outline">
            {ctaText}
          </Button>
        </div>
      )}
    </div>
  );
}
