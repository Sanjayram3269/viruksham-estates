"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  priority: string;
  assigned_to: string | null;
  project_slug: string | null;
  created_at: string;
  source: string;
};
type Task = {
  id: string;
  enquiry_id: string;
  title: string;
  due_at: string;
  status: string;
  assigned_to: string | null;
};
type Note = {
  id: string;
  enquiry_id: string;
  body: string;
  created_at: string;
};
type Activity = {
  id: string;
  target_id: string;
  action: string;
  created_at: string;
};
type Notification = {
  id: string;
  title: string;
  body: string;
  category: string;
  priority: string;
  action_url: string;
  read_at: string | null;
  created_at: string;
};
type Preferences = {
  in_app: boolean;
  daily_summary: boolean;
  weekly_summary: boolean;
  timezone: string;
  summary_hour: number;
  sla_hours: number;
};
type Business = {
  business_name: string;
  office_address: string;
  public_email: string;
  public_phone: string;
  timezone: string;
  followup_hours: number;
};
type Data = {
  enquiries?: Enquiry[];
  tasks?: Task[];
  notes?: Note[];
  activity?: Activity[];
  assignees?: { id: string; full_name: string }[];
  notifications?: Notification[];
  preferences?: Preferences;
  business?: Business;
  profile?: { fullName: string };
  jobs?: {
    id: string;
    category: string;
    status: string;
    attempts: number;
    last_error: string | null;
  }[];
  runs?: {
    id: string;
    started_at: string;
    delivered: number;
    failed: number;
  }[];
  truncated?: boolean;
};
const statuses = [
  "NEW",
  "IN_REVIEW",
  "CONTACTED",
  "FOLLOW_UP",
  "QUALIFIED",
  "CONVERTED",
  "CLOSED",
  "NOT_INTERESTED",
  "ARCHIVED",
];
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
const defaults: Preferences = {
  in_app: true,
  daily_summary: true,
  weekly_summary: true,
  timezone: "Asia/Kolkata",
  summary_hour: 9,
  sla_hours: 24,
};
const input = "w-full border border-stone-300 bg-white px-3 py-2.5 text-sm";

export function OperationsWorkspace({
  view,
  initialProject = "",
}: {
  view: "crm" | "tasks" | "notifications" | "settings" | "analytics";
  initialProject?: string;
}) {
  const [data, setData] = useState<Data>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState(initialProject);
  const [filter, setFilter] = useState("ALL");
  const [preferences, setPreferences] = useState(defaults);
  const [business, setBusiness] = useState<Business | null>(null);
  const [start, setStart] = useState(() =>
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
  );
  const [end, setEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const activeRequest = useRef<AbortController | null>(null);
  const load = useCallback(
    () => {
      activeRequest.current?.abort();
      const controller = new AbortController();
      activeRequest.current = controller;
      return fetch(
        `/api/admin/operations?view=${view}&start=${start}T00:00:00.000Z&end=${end}T23:59:59.999Z`,
        { signal: controller.signal },
      )
        .then(async (response) => {
          const body = await response.json();
          if (controller.signal.aborted) return;
          setError("");
          if (!response.ok) throw new Error(body.error);
          setData(body);
          if (body.preferences) setPreferences(body.preferences);
          if (body.business) setBusiness(body.business);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Workspace unavailable");
        })
        .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    },
    [view, start, end],
  );
  useEffect(() => {
    void load();
    return () => activeRequest.current?.abort();
  }, [load]);
  async function save(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage("Saved to the database.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }
  const lead = data.enquiries?.find((x) => x.id === selected);
  const title = {
    crm: "Enquiry workspace",
    tasks: "Follow-ups",
    notifications: "Notification centre",
    settings: "Workspace settings",
    analytics: "Business activity",
  }[view];
  const leads = (data.enquiries || []).filter(
    (x) =>
      (filter === "ALL" || x.status === filter) &&
      [x.name, x.email, x.phone, x.project_slug].some((v) =>
        v?.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  const tasks = (data.tasks || []).filter(
    (x) => !selected || view === "tasks" || x.enquiry_id === selected,
  );
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker text-[#8e7153]">
            Operations / persisted records
          </p>
          <h1 className="display-serif mt-3 text-4xl text-[#182320]">
            {title}
          </h1>
        </div>
        <button
          className={input + " !w-auto"}
          onClick={() => void load()}
          disabled={busy}
        >
          {busy ? "Loading…" : "Refresh"}
        </button>
      </header>
      {error && (
        <div
          role="alert"
          className="border border-red-300 bg-red-50 p-4 text-red-900"
        >
          {error}
        </div>
      )}
      {message && (
        <p role="status" className="bg-green-50 p-4">
          {message}
        </p>
      )}
      {view === "crm" && (
        <>
          <div className="flex flex-wrap gap-3">
            <input
              aria-label="Search enquiries"
              placeholder="Search name, phone, email or project"
              className={input + " max-w-md"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label="Filter enquiries by status"
              className={input + " max-w-xs"}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>ALL</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <p className="text-xs">
            Most recent 500 enquiries. Dates shown in Asia/Kolkata.
          </p>
          <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
            <div className="space-y-2">
              {leads.map((item) => (
                <button
                  onClick={() => setSelected(item.id)}
                  key={item.id}
                  className={`w-full border p-4 text-left ${selected === item.id ? "border-[#174f35] bg-[#edf3e5]" : "bg-white"}`}
                >
                  <strong>{item.name}</strong>
                  <p className="text-sm">
                    {item.project_slug || "General enquiry"} · {item.status}
                  </p>
                  <p className="text-xs">
                    {item.priority} · {date(item.created_at)}
                  </p>
                </button>
              ))}
              {!leads.length && !busy && <p>No enquiries in this selection.</p>}
            </div>
            {lead ? (
              <div className="space-y-6 border bg-white p-5">
                <div>
                  <h2 className="display-serif text-3xl">{lead.name}</h2>
                  <a href={`mailto:${lead.email}`} className="block underline">
                    {lead.email}
                  </a>
                  <a href={`tel:${lead.phone}`} className="underline">
                    {lead.phone}
                  </a>
                  <p className="mt-4 whitespace-pre-wrap">{lead.message}</p>
                  <p className="mt-3 text-xs">
                    Source: {lead.source} · Project:{" "}
                    {lead.project_slug || "Not specified"}
                  </p>
                </div>
                <form
                  key={lead.id + lead.status + lead.priority}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save({
                      action: "enquiry",
                      id: lead.id,
                      status: f.get("status"),
                      priority: f.get("priority"),
                      assigned_to: f.get("assigned_to") || null,
                    });
                  }}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <label>
                    Status
                    <select
                      name="status"
                      defaultValue={lead.status}
                      className={input}
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      name="priority"
                      defaultValue={lead.priority}
                      className={input}
                    >
                      {["LOW", "NORMAL", "HIGH", "URGENT"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Assignee
                    <select
                      name="assigned_to"
                      defaultValue={lead.assigned_to || ""}
                      className={input}
                    >
                      <option value="">Unassigned</option>
                      {data.assignees?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={busy}
                    className="rounded bg-[#174f35] px-4 py-3 text-white sm:col-span-3"
                  >
                    Save enquiry
                  </button>
                </form>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save({
                      action: "note",
                      enquiry_id: lead.id,
                      body: f.get("body"),
                    });
                    e.currentTarget.reset();
                  }}
                >
                  <label>
                    Internal note
                    <textarea
                      name="body"
                      required
                      maxLength={5000}
                      className={input}
                    />
                  </label>
                  <button disabled={busy} className="mt-2 border px-4 py-2">
                    Add note
                  </button>
                </form>
                <section>
                  <h3 className="font-bold">Notes</h3>
                  {data.notes
                    ?.filter((n) => n.enquiry_id === lead.id)
                    .map((n) => (
                      <article key={n.id} className="border-b py-3">
                        <p className="whitespace-pre-wrap">{n.body}</p>
                        <small>{date(n.created_at)}</small>
                      </article>
                    ))}
                </section>
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save({
                      action: "task",
                      enquiry_id: lead.id,
                      title: f.get("title"),
                      due_at: f.get("due_at")
                        ? new Date(String(f.get("due_at"))).toISOString()
                        : undefined,
                      assigned_to: f.get("assigned_to") || null,
                      reminder_minutes: Number(f.get("reminder_minutes")),
                    });
                  }}
                >
                  <h3 className="font-bold">Schedule follow-up</h3>
                  <label>
                    Task
                    <input
                      name="title"
                      required
                      maxLength={200}
                      className={input}
                    />
                  </label>
                  <label>
                    Due date (your device timezone; blank uses the workspace
                    default)
                    <input
                      name="due_at"
                      type="datetime-local"
                      className={input}
                    />
                  </label>
                  <label>
                    Reminder minutes before
                    <input
                      name="reminder_minutes"
                      type="number"
                      defaultValue={60}
                      min={0}
                      max={10080}
                      className={input}
                    />
                  </label>
                  <label>
                    Assignee
                    <select
                      name="assigned_to"
                      defaultValue={lead.assigned_to || ""}
                      className={input}
                    >
                      <option value="">Team</option>
                      {data.assignees?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button disabled={busy} className="border px-4 py-2">
                    Create follow-up
                  </button>
                </form>
                <section>
                  <h3 className="font-bold">Activity timeline</h3>
                  {data.activity
                    ?.filter((a) => a.target_id === lead.id)
                    .map((a) => (
                      <p key={a.id} className="border-b py-2 text-sm">
                        {a.action.replaceAll("_", " ")} · {date(a.created_at)}
                      </p>
                    ))}
                </section>
              </div>
            ) : (
              <p className="p-6">
                Select an enquiry to review its details and next steps.
              </p>
            )}
          </div>
        </>
      )}
      {(view === "tasks" || (view === "crm" && lead)) && (
        <section className="space-y-3">
          <h2 className="display-serif text-2xl">Follow-up history</h2>
          {tasks.map((task) => (
            <form
              key={task.id + task.due_at + task.status}
              className="flex flex-wrap items-end gap-3 border bg-white p-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void save({
                  action: "task_update",
                  id: task.id,
                  status: f.get("status"),
                  due_at: new Date(String(f.get("due_at"))).toISOString(),
                });
              }}
            >
              <div className="min-w-48 flex-1">
                <strong>{task.title}</strong>
                <p className="text-sm">
                  {task.status === "PENDING" &&
                  new Date(task.due_at) < new Date()
                    ? "OVERDUE"
                    : task.status}{" "}
                  · {date(task.due_at)}
                </p>
              </div>
              <label>
                Reschedule
                <input
                  name="due_at"
                  type="datetime-local"
                  required
                  defaultValue={new Date(
                    +new Date(task.due_at) -
                      new Date(task.due_at).getTimezoneOffset() * 60000,
                  )
                    .toISOString()
                    .slice(0, 16)}
                  className={input}
                />
              </label>
              <label>
                Status
                <select
                  name="status"
                  defaultValue={task.status}
                  className={input}
                >
                  {["PENDING", "COMPLETED", "CANCELLED"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <button disabled={busy} className="border px-4 py-2">
                Save task
              </button>
            </form>
          ))}
          {!tasks.length && <p>No follow-up records.</p>}
        </section>
      )}
      {view === "notifications" && (
        <>
          <div className="flex flex-wrap gap-4">
            <p>
              {data.notifications?.filter((n) => !n.read_at).length || 0} unread
              in the latest 100 notifications
            </p>
            <button
              onClick={() => void save({ action: "read" })}
              className="underline"
            >
              Mark all as read
            </button>
          </div>
          {data.notifications?.map((n) => (
            <article
              key={n.id}
              className={`border p-5 ${n.read_at ? "bg-white" : "bg-[#edf3e5]"}`}
            >
              <p className="text-xs">
                {n.category} · {n.priority} · {date(n.created_at)}
              </p>
              <h2 className="mt-2 font-bold">{n.title}</h2>
              <p className="my-3">{n.body}</p>
              <a className="mr-5 underline" href={n.action_url}>
                Open workspace
              </a>
              <button
                className="underline"
                onClick={() =>
                  void save({
                    action: "read",
                    id: n.id,
                    unread: Boolean(n.read_at),
                  })
                }
              >
                {n.read_at ? "Mark unread" : "Mark read"}
              </button>
            </article>
          ))}
          {!data.notifications?.length && !busy && <p>No notifications yet.</p>}
          <form
            className="grid gap-4 border bg-white p-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ action: "preferences", ...preferences });
            }}
          >
            <h2 className="font-bold sm:col-span-2">
              Your notification preferences
            </h2>
            {(["in_app", "daily_summary", "weekly_summary"] as const).map(
              (k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={preferences[k]}
                    onChange={(e) =>
                      setPreferences({ ...preferences, [k]: e.target.checked })
                    }
                  />{" "}
                  {k.replaceAll("_", " ")}
                </label>
              ),
            )}
            <label>
              Timezone
              <input
                className={input}
                value={preferences.timezone}
                onChange={(e) =>
                  setPreferences({ ...preferences, timezone: e.target.value })
                }
              />
            </label>
            <label>
              Summary hour (0–23)
              <input
                className={input}
                type="number"
                min={0}
                max={23}
                value={preferences.summary_hour}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    summary_hour: Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              Uncontacted SLA (hours)
              <input
                className={input}
                type="number"
                min={1}
                max={168}
                value={preferences.sla_hours}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    sla_hours: Number(e.target.value),
                  })
                }
              />
            </label>
            <button disabled={busy} className="border p-3">
              Save preferences
            </button>
          </form>
          <h2 className="font-bold">Automation execution history</h2>
          {data.runs?.map((r) => (
            <p key={r.id}>
              {date(r.started_at)} · {r.delivered} delivered / {r.failed} failed
            </p>
          ))}
          <h3 className="font-bold">Recent job delivery state</h3>
          {data.jobs?.map((j) => (
            <p key={j.id} className="border-b py-2 text-sm">
              {j.category} · {j.status} · {j.attempts} attempts{" "}
              {j.last_error && "· A delivery error was recorded."}
            </p>
          ))}
        </>
      )}
      {view === "settings" && business && (
        <>
          <form
            className="grid gap-4 border bg-white p-6 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void save({ action: "business", ...business });
            }}
          >
            <p className="text-sm sm:col-span-2">
              Store approved business information only. External email delivery
              is not configured.
            </p>
            {(
              [
                "business_name",
                "office_address",
                "public_email",
                "public_phone",
                "timezone",
              ] as const
            ).map((k) => (
              <label key={k}>
                {k.replaceAll("_", " ")}
                <input
                  className={input}
                  value={business[k]}
                  onChange={(e) =>
                    setBusiness({ ...business, [k]: e.target.value })
                  }
                />
              </label>
            ))}
            <label>
              Default follow-up hours
              <input
                type="number"
                min={1}
                max={720}
                className={input}
                value={business.followup_hours}
                onChange={(e) =>
                  setBusiness({
                    ...business,
                    followup_hours: Number(e.target.value),
                  })
                }
              />
            </label>
            <button disabled={busy} className="border p-3">
              Save business profile
            </button>
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save({
                action: "profile",
                full_name: new FormData(e.currentTarget).get("full_name"),
              });
            }}
          >
            <label>
              Your display name
              <input
                name="full_name"
                required
                defaultValue={data.profile?.fullName}
                className={input}
              />
            </label>
            <button disabled={busy} className="mt-3 border p-3">
              Save profile
            </button>
          </form>
          <p>
            Access is verified by server-side role checks. Password and provider
            credentials are managed in Supabase, outside this workspace.
          </p>
        </>
      )}
      {view === "analytics" && (
        <>
          <div className="flex flex-wrap gap-4">
            <label>
              From
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className={input}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className={input}
              />
            </label>
          </div>
          {data.truncated && (
            <p role="alert">
              Results exceed the 10,000-record limit; narrow the date range.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Enquiries", data.enquiries?.length || 0],
              [
                "Converted",
                (data.enquiries || []).filter((x) => x.status === "CONVERTED")
                  .length,
              ],
              [
                "Follow-ups completed",
                (data.tasks || []).filter((x) => x.status === "COMPLETED")
                  .length,
              ],
            ].map(([label, value]) => (
              <article key={label} className="border bg-white p-6">
                <p>{label}</p>
                <strong className="text-4xl">{value}</strong>
              </article>
            ))}
          </div>
          {[
            [
              "Enquiries by status",
              (data.enquiries || []).map((x) => x.status),
            ],
            [
              "Enquiries by project",
              (data.enquiries || []).map((x) => x.project_slug || "General"),
            ],
            [
              "Enquiries by day",
              (data.enquiries || []).map((x) => x.created_at.slice(0, 10)),
            ],
            [
              "Project publication activity",
              (data.activity || [])
                .filter((x) => x.action === "PROJECT_PUBLISHED")
                .map((x) => x.created_at.slice(0, 10)),
            ],
          ].map(([label, values]) => (
            <section key={String(label)} className="border bg-white p-5">
              <h2 className="font-bold">{label}</h2>
              {Object.entries(
                (values as string[]).reduce<Record<string, number>>(
                  (all, x) => ({ ...all, [x]: (all[x] || 0) + 1 }),
                  {},
                ),
              )
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([label, count]) => (
                  <div
                    key={label}
                    className="flex justify-between border-b py-2"
                  >
                    <span>{label}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
            </section>
          ))}
          <p>
            Figures use persisted records within the selected UTC date range.
            Conversion counts are reported without claiming causal attribution.
          </p>
        </>
      )}
    </div>
  );
}
