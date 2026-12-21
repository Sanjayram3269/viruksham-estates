"use client";
import { useCallback, useEffect, useState } from "react";

type MediaItem = {
  id: string;
  url: string;
  media_type: string;
  caption: string;
  display_order?: number;
};

export function ProjectMediaEditor({ projectId }: { projectId: string }) {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      fetch(`/api/admin/projects/media?id=${projectId}`)
        .then(async (r) => {
          const b = await r.json();
          if (!r.ok) throw new Error(b.error);
          setMedia(b.media);
          setError("");
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false)),
    [projectId],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function removeMedia(item: MediaItem) {
    if (!window.confirm(`Delete this ${item.media_type} media slot?`)) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/projects/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Media slot could not be deleted.");
      setMessage("Media slot deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Media slot could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 border bg-white p-6">
      <h2 className="display-serif text-2xl">Approved media slots</h2>
      <p className="my-3 text-sm">
        Add approved asset URLs when supplied. No final company photography has
        been uploaded by this implementation.
      </p>
      {error && (
        <p role="alert" className="my-3 border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="my-3 border border-green-300 bg-green-50 p-3 text-sm text-green-900">
          {message}
        </p>
      )}
      {loading ? (
        <p role="status" className="text-sm text-stone-600">Loading media slots…</p>
      ) : media.length === 0 ? (
        <p className="text-sm text-stone-600">No media slots have been added yet.</p>
      ) : (
        media.map((m) => (
          <div
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b py-3 text-xs"
          >
            <span className="break-all">
              {m.media_type} · {m.caption || m.url}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void removeMedia(m)}
              className="border border-red-300 px-3 py-1.5 text-red-800 hover:bg-red-50 disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        ))
      )}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const formElement = e.currentTarget;
          const f = new FormData(formElement);
          setBusy(true);
          setMessage("");
          setError("");
          try {
            const r = await fetch("/api/admin/projects/media", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...Object.fromEntries(f),
                project_id: projectId,
                display_order: Number(f.get("display_order")),
              }),
            });
            const b = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(b.error || "Media slot could not be saved.");
            formElement.reset();
            setMessage("Media slot saved.");
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Media slot could not be saved.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Type
          <select name="media_type" className="w-full border p-3">
            {["cover", "gallery", "masterplan", "walkthrough"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Display order
          <input
            name="display_order"
            type="number"
            min={0}
            defaultValue={0}
            className="w-full border p-3"
          />
        </label>
        <label>
          Approved HTTPS URL
          <input name="url" type="url" required className="w-full border p-3" />
        </label>
        <label>
          Caption / alternative text
          <input name="caption" maxLength={500} className="w-full border p-3" />
        </label>
        <button disabled={busy} className="border p-3 disabled:opacity-50">
          {busy ? "Saving…" : "Add media slot"}
        </button>
      </form>
    </section>
  );
}
