"use client";
import { useCallback, useEffect, useState } from "react";
import type { ContentType } from "@/lib/validations/content";

type FieldDef = {
  name: string;
  label: string;
  kind: "text" | "textarea" | "number" | "checkbox" | "select";
  options?: readonly string[];
  placeholder?: string;
  required?: boolean;
};
type Item = Record<string, unknown> & { id: string };

const TABS: { type: ContentType; label: string }[] = [
  { type: "team_members", label: "Team members" },
  { type: "testimonials", label: "Testimonials" },
  { type: "company_timeline", label: "Company timeline" },
  { type: "construction_services", label: "Construction services" },
];

const FIELDS: Record<ContentType, FieldDef[]> = {
  team_members: [
    { name: "name", label: "Name", kind: "text", required: true },
    { name: "role", label: "Role", kind: "text", required: true },
    { name: "bio", label: "Short biography", kind: "textarea" },
    { name: "image_url", label: "Image URL (HTTPS or site path)", kind: "text", placeholder: "Optional" },
    { name: "display_order", label: "Display order", kind: "number" },
    { name: "is_published", label: "Published on the website", kind: "checkbox" },
  ],
  testimonials: [
    { name: "author", label: "Author", kind: "text", required: true },
    { name: "role", label: "Author role", kind: "text" },
    { name: "quote", label: "Quote", kind: "textarea", required: true },
    { name: "project_title", label: "Project title", kind: "text" },
    { name: "display_order", label: "Display order", kind: "number" },
    { name: "is_published", label: "Published on the website", kind: "checkbox" },
  ],
  company_timeline: [
    { name: "year", label: "Year", kind: "text", required: true },
    { name: "title", label: "Title", kind: "text", required: true },
    { name: "description", label: "Description", kind: "textarea", required: true },
    { name: "display_order", label: "Display order", kind: "number" },
    { name: "is_published", label: "Published on the website", kind: "checkbox" },
  ],
  construction_services: [
    { name: "title", label: "Title", kind: "text", required: true },
    { name: "slug", label: "Slug", kind: "text", placeholder: "lowercase-words-with-hyphens", required: true },
    {
      name: "service_type",
      label: "Service type",
      kind: "select",
      options: ["TURNKEY_CONSTRUCTION", "ARCHITECTURAL_DESIGN", "INTERIOR_BUILD", "RENOVATION"],
      required: true,
    },
    { name: "description", label: "Description", kind: "textarea", required: true },
    { name: "estimated_cost_per_sqft", label: "Estimated cost per sqft", kind: "text" },
    { name: "typical_timeline", label: "Typical timeline", kind: "text" },
    { name: "included_deliverables", label: "Included deliverables (comma or new line separated)", kind: "textarea" },
    { name: "display_order", label: "Display order", kind: "number" },
    { name: "is_published", label: "Published on the website", kind: "checkbox" },
  ],
};

function titleOf(type: ContentType, item: Item): string {
  if (type === "team_members") return String(item.name ?? "Team member");
  if (type === "testimonials") return String(item.author ?? "Testimonial");
  if (type === "company_timeline") return `${String(item.year ?? "")} · ${String(item.title ?? "")}`;
  return String(item.title ?? "Service");
}

function emptyDraft(type: ContentType): Record<string, unknown> {
  const draft: Record<string, unknown> = { display_order: 0, is_published: false };
  for (const field of FIELDS[type]) {
    if (!(field.name in draft)) {
      if (field.kind === "select") draft[field.name] = field.options?.[0] ?? "";
      else if (field.kind === "checkbox") draft[field.name] = false;
      else if (field.kind === "number") draft[field.name] = 0;
      else draft[field.name] = "";
    }
  }
  return draft;
}

const inputClass = "mt-1 w-full border border-stone-300 bg-white px-3 py-2.5 text-sm";

export function ContentManager() {
  const [type, setType] = useState<ContentType>("team_members");
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState<Record<string, unknown>>(() => emptyDraft("team_members"));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(
    (contentType: ContentType) => {
      return fetch(`/api/admin/content?type=${contentType}`)
        .then(async (response) => {
          const body = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(body.error || "Content could not be loaded.");
          setItems(Array.isArray(body.items) ? body.items : []);
          setError("");
        })
        .catch((e) => setError(e instanceof Error ? e.message : "Content could not be loaded."))
        .finally(() => setLoading(false));
    },
    [],
  );

  useEffect(() => {
    void load(type);
  }, [type, load]);

  function switchType(next: ContentType) {
    setType(next);
    setLoading(true);
    setItems([]);
    setEditingId(null);
    setDraft(emptyDraft(next));
    setMessage("");
    setError("");
  }

  function startEdit(item: Item) {
    const next: Record<string, unknown> = { ...emptyDraft(type), ...item };
    if (type === "construction_services" && Array.isArray(next.included_deliverables)) {
      next.included_deliverables = next.included_deliverables.join(", ");
    }
    setDraft(next);
    setEditingId(item.id);
    setMessage("");
    setError("");
  }

  function startNew() {
    setDraft(emptyDraft(type));
    setEditingId(null);
    setMessage("");
    setError("");
  }

  async function removeItem(item: Item) {
    if (!window.confirm(`Delete “${titleOf(type, item)}”? This cannot be undone.`)) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id: item.id }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Content could not be deleted.");
      if (editingId === item.id) startNew();
      setMessage("Content deleted.");
      await load(type);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Content could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const payload: Record<string, unknown> = { type };
    if (editingId) payload.id = editingId;
    for (const field of FIELDS[type]) {
      const value = draft[field.name];
      if (field.kind === "checkbox") payload[field.name] = Boolean(value);
      else if (field.kind === "number") payload[field.name] = Number(value ?? 0);
      else payload[field.name] = typeof value === "string" ? value : "";
    }
    try {
      const response = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Content could not be saved.");
      if (body.item?.id) {
        setEditingId(body.item.id);
        startEdit(body.item as Item);
      }
      setMessage("Saved to the database.");
      await load(type);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Content could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="editorial-kicker text-[#8e7153]">Content / company information</p>
        <h1 className="display-serif mt-3 text-4xl text-[#182320]">Team &amp; company content</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#5d5a52]">
          Manage team profiles, testimonials, the company timeline and construction
          services. Records marked as published are visible through the public data
          policies; drafts stay private.
        </p>
      </header>

      <div role="tablist" aria-label="Content types" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.type}
            type="button"
            role="tab"
            aria-selected={type === tab.type}
            onClick={() => switchType(tab.type)}
            className={`rounded-full border px-4 py-2.5 text-xs font-semibold ${
              type === tab.type
                ? "border-[#174f35] bg-[#174f35] text-white"
                : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}
      {message && (
        <p role="status" className="border border-green-300 bg-green-50 p-4 text-sm text-green-900">
          {message}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <section aria-label="Saved records" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="display-serif text-2xl">Saved records</h2>
            <button type="button" onClick={startNew} className="border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold">
              Add new
            </button>
          </div>
          {loading ? (
            <p role="status" className="text-sm text-stone-600">Loading records…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-stone-600">No records for this content type yet.</p>
          ) : (
            items.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 border bg-white p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{titleOf(type, item)}</p>
                  <p className="text-xs text-stone-600">
                    {item.is_published ? "Published" : "Draft"} · order {String(item.display_order ?? 0)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="border border-stone-300 px-3 py-1.5 text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removeItem(item)}
                    className="border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-800 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        <form onSubmit={save} className="space-y-4 border bg-white p-6">
          <h2 className="display-serif text-2xl">
            {editingId ? "Edit record" : "Create record"}
          </h2>
          {FIELDS[type].map((field) => (
            <label key={field.name} className="block text-sm">
              {field.label}
              {field.kind === "checkbox" ? (
                <span className="mt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(draft[field.name])}
                    onChange={(e) => setDraft({ ...draft, [field.name]: e.target.checked })}
                  />
                  <span className="text-xs text-stone-600">Visible when published</span>
                </span>
              ) : field.kind === "textarea" ? (
                <textarea
                  name={field.name}
                  required={field.required}
                  rows={field.name === "description" || field.name === "quote" ? 4 : 3}
                  value={String(draft[field.name] ?? "")}
                  placeholder={field.placeholder}
                  onChange={(e) => setDraft({ ...draft, [field.name]: e.target.value })}
                  className={inputClass}
                />
              ) : field.kind === "select" ? (
                <select
                  name={field.name}
                  required={field.required}
                  value={String(draft[field.name] ?? "")}
                  onChange={(e) => setDraft({ ...draft, [field.name]: e.target.value })}
                  className={inputClass}
                >
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name={field.name}
                  required={field.required}
                  type={field.kind === "number" ? "number" : "text"}
                  min={field.kind === "number" ? 0 : undefined}
                  max={field.kind === "number" ? 10000 : undefined}
                  value={String(draft[field.name] ?? "")}
                  placeholder={field.placeholder}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      [field.name]: field.kind === "number" ? Number(e.target.value) : e.target.value,
                    })
                  }
                  className={inputClass}
                />
              )}
            </label>
          ))}
          <div className="flex flex-wrap gap-3">
            <button disabled={busy} className="rounded bg-[#174f35] px-5 py-3 text-sm text-white disabled:opacity-50">
              {busy ? "Saving…" : editingId ? "Update record" : "Create record"}
            </button>
            {editingId && (
              <button type="button" onClick={startNew} className="border px-5 py-3 text-sm">
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
