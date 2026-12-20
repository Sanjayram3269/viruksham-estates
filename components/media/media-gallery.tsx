"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ExternalLink, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GalleryItem {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
  meta?: string;
  alt: string;
  note?: string;
}

interface MediaGalleryProps {
  items: GalleryItem[];
  variant?: "photos" | "documents";
  className?: string;
}

const photoSpansByCount: Record<number, string[]> = {
  4: [
    "col-span-12 md:col-span-7 aspect-[16/10]",
    "col-span-6 md:col-span-5 aspect-[4/3]",
    "col-span-6 md:col-span-5 aspect-[4/3]",
    "col-span-12 md:col-span-7 aspect-[16/10]",
  ],
  5: [
    "col-span-12 md:col-span-7 aspect-[16/10]",
    "col-span-6 md:col-span-5 aspect-[4/3]",
    "col-span-6 md:col-span-4 aspect-[4/3]",
    "col-span-12 md:col-span-4 aspect-[4/3]",
    "col-span-12 md:col-span-4 aspect-[4/3]",
  ],
};

const defaultPhotoSpans = [
  "col-span-12 aspect-[4/3]",
  "col-span-6 aspect-[4/3]",
  "col-span-6 aspect-[4/3]",
];

export function MediaGallery({ items, variant = "photos", className }: MediaGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const active = index === null ? null : items[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
    if (index === null && dialog.open) dialog.close();
  }, [index]);

  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (direction: 1 | -1) =>
      setIndex((current) =>
        current === null ? current : (current + direction + items.length) % items.length
      ),
    [items.length]
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, step]);

  if (items.length === 0) return null;

  const isDocuments = variant === "documents";
  const photoSpans = photoSpansByCount[items.length] ?? defaultPhotoSpans;

  return (
    <div className={className}>
      <div
        className={cn(
          "grid gap-3 sm:gap-4",
          isDocuments ? "md:grid-cols-3" : "grid-cols-12"
        )}
      >
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Open preview: ${item.title}`}
            className={cn(
              "media-card group relative block overflow-hidden rounded-[1.2rem] border text-left focus-visible:outline-none",
              isDocuments
                ? "border-[var(--line)] bg-[var(--cream)]"
                : cn("border-black/10 bg-[var(--sand)]", photoSpans[i % photoSpans.length])
            )}
          >
            {isDocuments ? (
              <>
                <span className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#efe9de] p-4 sm:p-6">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="media-image h-full w-full object-contain drop-shadow-[0_14px_28px_rgba(30,28,22,0.18)]"
                  />
                  <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/70 bg-white/80 text-[var(--charcoal)] shadow-sm backdrop-blur-md">
                    <Maximize2 size={15} />
                  </span>
                </span>
                <span className="flex items-start justify-between gap-4 border-t border-[var(--line)] p-5">
                  <span className="block">
                    <span className="block text-[9.5px] font-bold uppercase tracking-[0.2em] text-[var(--bronze)]">
                      {item.meta ?? "Document"}
                    </span>
                    <span className="display-serif mt-1 block text-xl text-[var(--charcoal)]">
                      {item.title}
                    </span>
                  </span>
                  <ArrowRight
                    size={17}
                    className="mt-1 shrink-0 text-[var(--bronze)] transition group-hover:translate-x-1"
                  />
                </span>
              </>
            ) : (
              <>
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="media-image object-cover object-center"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-[#10140f]/75 via-transparent to-transparent opacity-80 transition group-hover:opacity-95" />
                <span className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <span>
                    <span className="block text-[9.5px] font-semibold uppercase tracking-[0.19em] text-[var(--champagne)]">
                      {item.meta ?? "Documentary photograph"}
                    </span>
                    <span className="mt-1 block text-sm font-medium text-white">
                      {item.title}
                    </span>
                  </span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-md transition group-hover:bg-white/25">
                    <Maximize2 size={14} />
                  </span>
                </span>
              </>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        onClose={close}
        aria-label={active ? `${isDocuments ? "Document" : "Photograph"} preview: ${active.title}` : "Media preview"}
        className="m-auto w-[min(1080px,94vw)] max-w-none bg-transparent p-0 backdrop:bg-[#0f130f]/80"
      >
        {active && index !== null && (
          <div className="flex max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#151914] text-[var(--cream)] shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--champagne)]">
                  {active.meta ?? (isDocuments ? "Document" : "Documentary photograph")} · {index + 1} / {items.length}
                </p>
                <p className="display-serif mt-1 truncate text-2xl">{active.title}</p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close preview"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            <div
              className={cn(
                "relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-6",
                isDocuments ? "bg-[#efe9de]" : "bg-[#0e120e]"
              )}
            >
              <Image
                src={active.src}
                alt={active.alt}
                width={active.width}
                height={active.height}
                sizes="92vw"
                className={cn(
                  "mx-auto h-auto w-auto max-h-[64vh] max-w-full object-contain",
                  isDocuments && "rounded-sm shadow-[0_18px_40px_rgba(30,28,22,0.28)]"
                )}
              />
            </div>
            <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-xs leading-6 text-white/65">
                <p>{active.note ?? active.alt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {isDocuments && (
                  <a
                    href={active.src}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-white/10"
                  >
                    Original <ExternalLink size={13} />
                  </a>
                )}
                {items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label="Previous item"
                      className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10"
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label="Next item"
                      className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10"
                    >
                      <ArrowRight size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
