"use client";

import { useMemo, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { WorkCard } from "@/components/projects/work-card";
import type { WorkProject } from "@/lib/media/manifest";
import { cn } from "@/lib/utils";

type Filter = "ALL" | WorkProject["category"];

const filters: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All work" },
  { value: "RESIDENTIAL", label: "Residential" },
  { value: "COMMERCIAL", label: "Commercial" },
];

export function WorkExplorer({ works }: { works: WorkProject[] }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const visible = useMemo(
    () => (filter === "ALL" ? works : works.filter((work) => work.category === filter)),
    [filter, works]
  );

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter company work by category">
          {filters.map((item) => {
            const count =
              item.value === "ALL"
                ? works.length
                : works.filter((work) => work.category === item.value).length;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                className={cn(
                  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] transition",
                  filter === item.value
                    ? "border-[var(--champagne)] bg-[var(--champagne)] text-[var(--charcoal)]"
                    : "border-white/20 text-white/70 hover:border-white/45 hover:text-white"
                )}
              >
                {item.label}
                <span className={cn("text-[9px]", filter === item.value ? "text-[var(--charcoal)]/60" : "text-white/40")}>
                  {String(count).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/50" aria-live="polite">
          <LayoutGrid size={14} className="text-[var(--champagne)]" />
          {visible.length} {visible.length === 1 ? "work" : "works"} shown
        </p>
      </div>

      {visible.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {visible.map((work, index) => {
            const featured = index === 0 && work.category === "COMMERCIAL";
            return (
              <WorkCard
                key={work.id}
                work={work}
                featured={featured}
                tone="dark"
                className={featured ? "md:col-span-2" : ""}
              />
            );
          })}
        </div>
      ) : (
        <div className="border border-white/15 px-6 py-14 text-center text-sm text-white/60">
          No company work is listed in this category yet.
        </div>
      )}
    </div>
  );
}
