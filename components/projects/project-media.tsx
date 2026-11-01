import React from "react";
import Image from "next/image";
import { MediaPlaceholder } from "@/components/ui/media-placeholder";
import { cn } from "@/lib/utils";

interface ProjectMediaProps {
  type?: "cover" | "gallery" | "masterplan" | "walkthrough";
  label?: string;
  className?: string;
  src?: string;
}

export function ProjectMedia({ type = "cover", label, className, src }: ProjectMediaProps) {
  const defaultLabel = label || `PROJECT ${type.toUpperCase()} / PHOTO TO BE ADDED`;
  const variant = type === "masterplan" ? "land" : type === "cover" ? "project" : "detail";

  return (
    <div className={cn("relative h-full min-h-[240px] w-full overflow-hidden", className)}>
      {src && /^(https:\/\/|\/[^/])/.test(src) ? <Image src={src} alt={label || "Project media"} fill unoptimized sizes="(max-width: 768px) 100vw, 50vw" className="object-cover"/> : <MediaPlaceholder variant={variant} label={defaultLabel} className="h-full min-h-[240px]" />}
    </div>
  );
}
