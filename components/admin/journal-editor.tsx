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
  author_role?: string | null;
  cover_media_url?: string | null;
  is_published: boolean;
};
const fieldClass = "mt-2 w-full border p-3";
export function JournalEditor() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selected, setSelected] = useState<Post | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(
    () =>
      fetch("/api/admin/journal")
        .then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          setPosts(body.posts);
          setError("");
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function deleteSelected() {
    if (!selected) return;
    if (!window.confirm(`Delete “${selected.title}”? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/journal", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Article could not be deleted.");
      setSelected(null);
      setMessage("Article deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Article could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl">
      <p className="editorial-kicker">Editorial / approved content</p>
      <h1 className="display-serif my-5 text-4xl">The journal desk</h1>
      <p className="mb-6">
        Write plain text, separated into paragraphs. Drafts stay private.
        Publish only approved company content.
      </p>
      {error && (
        <div role="alert" className="mb-4 border border-red-300 bg-red-50 p-4 text-red-900">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="mb-4 border border-green-300 bg-green-50 p-4">
          {message}
        </div>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[.6fr_1.4fr]">
        <aside className="space-y-3">
          <button
            type="button"
            className="w-full border bg-white p-3"
            onClick={() => {
              setSelected(null);
              setMessage("");
              setError("");
            }}
          >
            New article
          </button>
          {loading && <p role="status">Loading articles…</p>}
          {!loading && posts.length === 0 && <p>No articles yet.</p>}
          {posts.map((post) => (
            <button
              type="button"
              className="block w-full border bg-white p-4 text-left"
              key={post.id}
              onClick={() => {
                setSelected(post);
                setMessage("");
                setError("");
              }}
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
            setMessage("");
            setError("");
            const formElement = e.currentTarget;
            const form = new FormData(formElement);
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
              setError(e instanceof Error ? e.message : "Save failed");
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
              "author_role",
              "cover_media_url",
              "excerpt",
              "content",
            ] as const
          ).map((field) => (
            <label className="block" key={field}>
              {field.replaceAll("_", " ")}
              {["content", "excerpt"].includes(field) ? (
                <textarea
                  name={field}
                  required={field !== "author_role"}
                  rows={field === "content" ? 15 : 3}
                  defaultValue={selected?.[field] || ""}
                  className={fieldClass}
                />
              ) : (
                <input
                  name={field}
                  required={
                    field !== "author_role" &&
                    field !== "cover_media_url"
                  }
                  type={field === "cover_media_url" ? "url" : "text"}
                  defaultValue={selected?.[field] || ""}
                  placeholder={
                    field === "cover_media_url"
                      ? "Optional HTTPS image URL or site path"
                      : field === "slug"
                        ? "lowercase-words-with-hyphens"
                        : field === "author_role"
                          ? "Optional, e.g. Founder"
                          : undefined
                  }
                  className={fieldClass}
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
          <div className="flex flex-wrap gap-3">
            <button
              disabled={busy}
              className="rounded bg-[#174f35] px-5 py-3 text-white disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save article"}
            </button>
            {selected && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void deleteSelected()}
                className="rounded border border-red-300 px-5 py-3 text-red-800 hover:bg-red-50 disabled:opacity-50"
              >
                Delete article
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
