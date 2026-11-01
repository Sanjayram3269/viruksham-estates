"use client";
import { useCallback, useEffect, useState } from "react";
export function ProjectMediaEditor({ projectId }: { projectId: string }) {
  const [media, setMedia] = useState<
    { id: string; url: string; media_type: string; caption: string }[]
  >([]);
  const [message, setMessage] = useState("");
  const load = useCallback(
    () =>
      fetch(`/api/admin/projects/media?id=${projectId}`)
        .then(async (r) => {
          const b = await r.json();
          if (!r.ok) throw new Error(b.error);
          setMedia(b.media);
        })
        .catch((e) => setMessage(e.message)),
    [projectId],
  );
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <section className="mt-8 border bg-white p-6">
      <h2 className="display-serif text-2xl">Approved media slots</h2>
      <p className="my-3 text-sm">
        Add approved asset URLs when supplied. No final company photography has
        been uploaded by this implementation.
      </p>
      <p role="status">{message}</p>
      {media.map((m) => (
        <p key={m.id} className="break-all border-b py-3 text-xs">
          {m.media_type} · {m.caption || m.url}
        </p>
      ))}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const r = await fetch("/api/admin/projects/media", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...Object.fromEntries(f),
              project_id: projectId,
              display_order: Number(f.get("display_order")),
            }),
          });
          const b = await r.json();
          setMessage(r.ok ? "Media slot saved." : b.error);
          if (r.ok) void load();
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
        <button className="border p-3">Add media slot</button>
      </form>
    </section>
  );
}
