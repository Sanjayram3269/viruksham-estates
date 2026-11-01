"use client";
import { useCallback, useEffect, useState } from "react";
type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author_name: string;
  is_published: boolean;
};
export function JournalEditor() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selected, setSelected] = useState<Post | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      fetch("/api/admin/journal")
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          setPosts(body.posts);
        })
        .catch((e) => setMessage(e.message)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <section className="mx-auto max-w-6xl">
      <p className="editorial-kicker">Editorial / approved content</p>
      <h1 className="display-serif my-5 text-4xl">The journal desk</h1>
      <p className="mb-6">
        Write plain text, separated into paragraphs. Drafts stay private.
        Publish only approved company content.
      </p>
      <div role="status">{message}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[.6fr_1.4fr]">
        <aside className="space-y-3">
          <button
            className="border bg-white p-3"
            onClick={() => setSelected(null)}
          >
            New article
          </button>
          {posts.map((post) => (
            <button
              className="block w-full border bg-white p-4 text-left"
              key={post.id}
              onClick={() => setSelected(post)}
            >
              {post.title}
              <small className="mt-2 block">
                {post.is_published ? "Published" : "Draft"}
              </small>
            </button>
          ))}
        </aside>
        <form
          key={selected?.id || "new"}
          className="space-y-4 border bg-white p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const form = new FormData(e.currentTarget);
            const values = Object.fromEntries(form);
            try {
              const response = await fetch("/api/admin/journal", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...values,
                  id: selected?.id,
                  is_published: form.get("is_published") === "on",
                  approved: form.get("approved") === "on",
                }),
              });
              const body = await response.json();
              if (!response.ok) throw new Error(body.error);
              setSelected(body.post);
              setMessage("Article saved.");
              await load();
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Save failed");
            } finally {
              setBusy(false);
            }
          }}
        >
          {(
            [
              "title",
              "slug",
              "category",
              "author_name",
              "excerpt",
              "content",
            ] as const
          ).map((field) => (
            <label className="block" key={field}>
              {field.replaceAll("_", " ")}
              {["content", "excerpt"].includes(field) ? (
                <textarea
                  name={field}
                  required
                  rows={field === "content" ? 15 : 3}
                  defaultValue={selected?.[field] || ""}
                  className="mt-2 w-full border p-3"
                />
              ) : (
                <input
                  name={field}
                  required
                  defaultValue={selected?.[field] || ""}
                  className="mt-2 w-full border p-3"
                />
              )}
            </label>
          ))}
          <label className="block">
            <input
              type="checkbox"
              name="is_published"
              defaultChecked={selected?.is_published}
            />{" "}
            Publish this article
          </label>
          <label className="block">
            <input type="checkbox" name="approved" /> I confirm the content and
            attribution are approved for publication.
          </label>
          <button
            disabled={busy}
            className="rounded bg-[#174f35] px-5 py-3 text-white"
          >
            {busy ? "Saving…" : "Save article"}
          </button>
        </form>
      </div>
    </section>
  );
}
