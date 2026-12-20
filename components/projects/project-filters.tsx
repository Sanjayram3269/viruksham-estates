"use client";

import React, { useState } from "react";
import { ProjectCategory, ProjectStatus } from "@/types/project";
import { cn } from "@/lib/utils";
import { SlidersHorizontal } from "lucide-react";

interface ProjectFiltersProps {
  onFilterChange?: (filters: {
    category: ProjectCategory | "ALL";
    status: ProjectStatus | "ALL";
  }) => void;
  className?: string;
  value?: { category: ProjectCategory | "ALL"; status: ProjectStatus | "ALL" };
}

const categories: Array<ProjectCategory | "ALL"> = ["ALL", "RESIDENTIAL", "PLOTS", "CONSTRUCTION", "COMMERCIAL"];
const statuses: Array<ProjectStatus | "ALL"> = ["ALL", "LIVE", "ONGOING", "UPCOMING", "COMPLETED", "SOLD_OUT"];

function label(value: string) {
  return value === "ALL"
    ? "All projects"
    : value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function ProjectFilters({ onFilterChange, className, value }: ProjectFiltersProps) {
  const [categoryState, setSelectedCategory] = useState<ProjectCategory | "ALL">("ALL");
  const [statusState, setSelectedStatus] = useState<ProjectStatus | "ALL">("ALL");
  const selectedCategory = value?.category ?? categoryState;
  const selectedStatus = value?.status ?? statusState;

  const publish = (category: ProjectCategory | "ALL", status: ProjectStatus | "ALL") => {
    onFilterChange?.({ category, status });
  };

  return (
    <div className={cn("space-y-4 border-y border-[var(--line)] py-5", className)}>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted-stone)]">
            <SlidersHorizontal size={13} className="text-[var(--bronze)]" /> Category
          </span>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category);
                publish(category, selectedStatus);
              }}
              aria-pressed={selectedCategory === category}
              className={cn(
                "min-h-10 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-200",
                selectedCategory === category
                  ? "border-[var(--charcoal)] bg-[var(--charcoal)] text-[var(--cream)]"
                  : "border-[var(--line)] bg-transparent text-[var(--muted-stone)] hover:border-[var(--bronze)] hover:text-[var(--charcoal)]"
              )}
            >
              {label(category)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--muted-stone)]">
          <span>Status</span>
          <select
            aria-label="Filter projects by status"
            value={selectedStatus}
            onChange={(event) => {
              const status = event.target.value as ProjectStatus | "ALL";
              setSelectedStatus(status);
              publish(selectedCategory, status);
            }}
            className="min-h-10 min-w-36 border border-[var(--line)] bg-[var(--cream)] px-3 text-xs font-medium normal-case tracking-normal text-[var(--charcoal)] outline-none focus:border-[var(--bronze)]"
          >
            {statuses.map((status) => (
              <option value={status} key={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
