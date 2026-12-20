import React from "react";
import { cn } from "@/lib/utils";

interface MediaPlaceholderProps {
  label?: string;
  className?: string;
  variant?: "hero" | "project" | "detail" | "land";
}

/**
 * Premium editorial placeholder for project media that has not been supplied.
 * To replace it, add the approved image URL to the project's `project_media`
 * record (media_type: cover or gallery) in Supabase, or add it to
 * lib/media/manifest.ts for company-supplied works.
 */
export function MediaPlaceholder({
  label = "Project image to be added",
  className,
  variant = "project",
}: MediaPlaceholderProps) {
  const isLand = variant === "land";

  return (
    <div
      className={cn(
        "relative isolate flex h-full min-h-[240px] w-full flex-col items-center justify-center overflow-hidden bg-[var(--sand)] text-center",
        className
      )}
      role="img"
      aria-label={`${label} — image placeholder`}
    >
      <svg
        viewBox="0 0 1200 820"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ve-placeholder-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#efe8dc" />
            <stop offset="55%" stopColor="#e2d8c7" />
            <stop offset="100%" stopColor="#c9d0c0" />
          </linearGradient>
          <pattern id="ve-placeholder-grid" width="72" height="72" patternUnits="userSpaceOnUse">
            <path d="M72 0H0V72" fill="none" stroke="#1d221e" strokeOpacity=".08" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="820" fill="url(#ve-placeholder-sky)" />
        <rect width="1200" height="820" fill="url(#ve-placeholder-grid)" />
        {isLand ? (
          <>
            <path d="M0 560L260 430L480 520L720 380L960 500L1200 400V820H0Z" fill="#c3c8b5" fillOpacity=".7" />
            <path d="M0 660L320 540L560 620L840 500L1200 610V820H0Z" fill="#aab39c" fillOpacity=".65" />
            <path d="M140 820L500 590L590 590L390 820Z" fill="#f5efe3" fillOpacity=".75" />
          </>
        ) : (
          <>
            <path d="M120 820V260H510V820Z" fill="#d3cab9" fillOpacity=".75" />
            <path d="M510 820V150H930V820Z" fill="#c4baa7" fillOpacity=".65" />
            <path d="M930 820V330H1140V820Z" fill="#cfc6b5" fillOpacity=".65" />
            <path d="M200 320H430V520H200ZM580 210H860V470H580ZM580 520H860V760H580Z" fill="none" stroke="#1d221e" strokeOpacity=".16" strokeWidth="2" />
          </>
        )}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-[#141813]/70 via-[#141813]/10 to-transparent" />
      <div className="relative z-10 flex max-w-xs flex-col items-center gap-3 px-6 pb-8 pt-16">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#141813]/45 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/90 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--champagne)]" />
          Image to be added
        </span>
        <p className="text-sm font-medium leading-6 text-white/90">{label}</p>
        <p className="text-[10px] uppercase tracking-[0.18em] text-white/60">
          Approved company photography pending
        </p>
      </div>
    </div>
  );
}
