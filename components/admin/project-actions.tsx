"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function ProjectActions({
  id,
  archived,
  onChanged,
}: {
  id: string;
  archived?: boolean;
  onChanged?: () => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function act(action: string) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/projects/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (action === "duplicate")
        router.push(`/admin/projects/${data.project.id}/edit`);
      else {
        setMessage(action === "archive" ? "Project archived and unpublished." : "Project restored as a draft.");
        router.refresh();
        onChanged?.();
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-3 flex flex-wrap gap-3 text-xs">
      <Link href={`/admin/projects/${id}/preview`} className="underline">
        Preview draft
      </Link>
      <button
        disabled={busy}
        onClick={() => void act("duplicate")}
        className="underline"
      >
        Duplicate as draft
      </button>
      <button
        disabled={busy}
        onClick={() => void act(archived ? "restore" : "archive")}
        className="underline"
      >
        {archived ? "Restore as draft" : "Archive and unpublish"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
