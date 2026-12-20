import React from "react";
import { cn } from "@/lib/utils";
import { EyebrowProps } from "@/types/ui";

export function Eyebrow({ children, className, ...props }: EyebrowProps) {
  return (
    <span
      className={cn(
        "editorial-kicker no-rule text-[var(--bronze)]",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
