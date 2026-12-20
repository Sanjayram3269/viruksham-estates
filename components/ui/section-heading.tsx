import React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./eyebrow";
import { SectionHeadingProps } from "@/types/ui";

const alignmentStyles = {
  left: "text-left items-start",
  center: "text-center items-center mx-auto",
  right: "text-right items-end ml-auto",
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
  ...props
}: SectionHeadingProps) {
  return (
    <div className={cn("flex max-w-3xl flex-col gap-4", alignmentStyles[align], className)} {...props}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="display-serif type-title text-[var(--charcoal)]">{title}</h2>
      {description && (
        <p className="type-lead max-w-2xl text-[var(--muted-stone)]">{description}</p>
      )}
    </div>
  );
}
