import React from "react";
import Image from "next/image";
import { MediaPlaceholder } from "@/components/ui/media-placeholder";
import { cn } from "@/lib/utils";

interface ProjectMediaProps {
  type?: "cover" | "gallery" | "masterplan" | "walkthrough";
  label?: string;
  alt?: string;
  className?: string;
  src?: string;
}

export function ProjectMedia({ type = "cover", label, alt, className, src }: ProjectMediaProps) {
  const defaultLabel = label || "Project image to be added";
  const variant = type === "masterplan" ? "land" : type === "cover" ? "project" : "detail";
  const valid = typeof src === "string" && /^(https:\/\/|\/[^/])/.test(src);

  return (
    <div className={cn("relative h-full min-h-[240px] w-full overflow-hidden", className)}>
      {valid ? (
        <Image
          src={src as string}
          alt={alt || label || "Project media"}
          fill
          unoptimized={(src as string).startsWith("https://")}
          sizes="(max-width: 768px) 100vw, 60vw"
          className="object-cover object-center"
        />
      ) : (
        <MediaPlaceholder variant={variant} label={defaultLabel} className="h-full min-h-[240px]" />
      )}
    </div>
  );
}
