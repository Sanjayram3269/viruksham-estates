"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, FileImage, FileText, LoaderCircle, Search, Upload, Video, X } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";

type MediaAsset = {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  alt_text?: string;
  created_at: string;
};

export default function AdminMediaPage() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);

  const loadAssets = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/media/upload", { credentials: "include" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Media could not be loaded.");
      setAssets(Array.isArray(body.assets) ? body.assets : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Media could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAssets();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredAssets = assets.filter((asset) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return asset.name.toLowerCase().includes(query) || (asset.alt_text?.toLowerCase().includes(query) ?? false);
  });

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function getIcon(type: string) {
    if (type.startsWith("image/")) return <FileImage size={20} />;
    if (type.startsWith("video/")) return <Video size={20} />;
    return <FileText size={20} />;
  }

  return (
    <Section className="bg-[#faf8f5]">
      <Container className="mx-auto max-w-[1500px] space-y-8">
        <SectionHeading
          eyebrow="MEDIA LIBRARY"
          title="Central media management"
          description="Upload, organize and reuse images, videos and documents across your projects and content."
        />

        {/* Upload area */}
        <div className="border-2 border-dashed border-[#d8d0c3] bg-[#fffdf9] p-8 text-center">
          <Upload size={32} className="mx-auto text-[#625d53]" />
          <p className="mt-3 text-sm font-medium text-[#183327]">Drag and drop files here, or click to browse</p>
          <p className="mt-1 text-xs text-[#625d53]">Supports images, videos and PDFs up to 10 MB</p>
          <input
            type="file"
            multiple
            accept="image/*,video/*,application/pdf"
            className="mt-4 block mx-auto text-sm"
            onChange={async (e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              setUploading(true);
              setError(null);
              try {
                for (let i = 0; i < files.length; i++) {
                  const file = files[i];
                  const formData = new FormData();
                  formData.append("file", file);
                  formData.append("alt_text", file.name);
                  const response = await fetch("/api/admin/media/upload", {
                    method: "POST",
                    credentials: "include",
                    body: formData,
                  });
                  const body = await response.json().catch(() => ({}));
                  if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Upload failed.");
                }
                await loadAssets();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed.");
              } finally {
                setUploading(false);
              }
            }}
          />
          {uploading && <p className="mt-2 text-sm text-[#246b37]">Uploading…</p>}
        </div>

        {/* Search */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 items-center gap-2 border border-[#d8d0c3] bg-[#fffdf9] px-3.5 py-2.5">
            <Search size={15} className="text-[#625d53]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or alt text…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#a49b8e]"
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="border border-[#d8aaa0] bg-[#fff4f1] p-4 text-sm text-[#8b3427]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-16 text-sm text-[#625d53]">
            <LoaderCircle size={18} className="animate-spin" />
            Loading media library…
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1ece2] text-[#183327]">
              <FileImage size={20} />
            </span>
            <h3 className="display-serif mt-4 text-2xl text-[#183327]">No media assets yet.</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#625d53]">
              Upload images, videos and documents to build your media library. Assets can be reused across projects and content.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAsset(asset)}
                className="group overflow-hidden border border-[#e3dcd1] bg-[#fffdf9] text-left transition hover:border-[#183327]"
              >
                <div className="relative aspect-square overflow-hidden bg-[#f1ece2]">
                  {asset.type.startsWith("image/") ? (
                    <img src={asset.url} alt={asset.alt_text || asset.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#625d53]">
                      {getIcon(asset.type)}
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-medium text-[#183327]">{asset.name}</p>
                  <p className="mt-1 text-xs text-[#625d53]">{formatBytes(asset.size)}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Asset detail modal */}
        {selectedAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedAsset(null)}>
            <div className="max-w-lg w-full bg-white p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="display-serif text-xl text-[#183327]">{selectedAsset.name}</h3>
                <button type="button" onClick={() => setSelectedAsset(null)} className="text-[#625d53] hover:text-[#183327]">
                  <X size={20} />
                </button>
              </div>
              {selectedAsset.type.startsWith("image/") && (
                <img src={selectedAsset.url} alt={selectedAsset.alt_text || selectedAsset.name} className="mb-4 w-full rounded" />
              )}
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Type:</span> {selectedAsset.type}</p>
                <p><span className="font-medium">Size:</span> {formatBytes(selectedAsset.size)}</p>
                <p><span className="font-medium">URL:</span> <a href={selectedAsset.url} target="_blank" rel="noopener noreferrer" className="text-[#246b37] underline">Open</a></p>
              </div>
            </div>
          </div>
        )}
      </Container>
    </Section>
  );
}
