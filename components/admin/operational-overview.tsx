import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export async function OperationalOverview() {
  const db = await createClient();
  const metrics = await Promise.all([
    db
      .from("projects")
      .select("id", { head: true, count: "exact" })
      .eq("is_published", true),
    db
      .from("projects")
      .select("id", { head: true, count: "exact" })
      .eq("is_published", false),
    db
      .from("projects")
      .select("id", { head: true, count: "exact" })
      .eq("status", "ONGOING"),
    db
      .from("projects")
      .select("id", { head: true, count: "exact" })
      .eq("status", "COMPLETED"),
    db
      .from("enquiries")
      .select("id", { head: true, count: "exact" })
      .eq("status", "NEW"),
    db
      .from("enquiry_tasks")
      .select("id", { head: true, count: "exact" })
      .eq("status", "PENDING"),
    db
      .from("enquiry_tasks")
      .select("id", { head: true, count: "exact" })
      .eq("status", "PENDING")
      .lt("due_at", new Date().toISOString()),
    db
      .from("notifications")
      .select("id", { head: true, count: "exact" })
      .is("read_at", null),
  ]);
  const [{ data: activity }, { data: tasks }] = await Promise.all([
    db
      .from("activity_logs")
      .select("id,action,created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    db
      .from("enquiry_tasks")
      .select("id,title,due_at")
      .eq("status", "PENDING")
      .order("due_at")
      .limit(5),
  ]);
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap justify-between gap-4">
        <h2 className="display-serif text-3xl">Your next decisions</h2>
        <Link className="underline" href="/admin/notifications">
          Open notification centre
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          "Published projects",
          "Draft projects",
          "Ongoing",
          "Completed",
          "New enquiries",
          "Pending follow-ups",
          "Overdue follow-ups",
          "Your unread notifications",
        ].map((label, i) => (
          <article key={label} className="border bg-white p-5">
            <p className="text-xs">{label}</p>
            <strong className="text-3xl">
              {metrics[i].error ? "—" : metrics[i].count}
            </strong>
          </article>
        ))}
      </div>
      {metrics.some((m) => m.error) && (
        <p role="status" className="text-sm">
          Some operational metrics are unavailable. Verify the operations
          migration and permissions.
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <article className="border bg-white p-5">
          <h3 className="font-bold">Recent activity</h3>
          {activity?.map((a) => (
            <p key={a.id} className="border-b py-3 text-sm">
              {a.action.replaceAll("_", " ")} ·{" "}
              {new Date(a.created_at).toLocaleDateString("en-IN")}
            </p>
          ))}
          {!activity?.length && (
            <p className="mt-3 text-sm">No activity loaded.</p>
          )}
        </article>
        <article className="border bg-white p-5">
          <h3 className="font-bold">Upcoming tasks</h3>
          {tasks?.map((t) => (
            <Link
              key={t.id}
              href="/admin/followups"
              className="block border-b py-3 text-sm"
            >
              {t.title} ·{" "}
              {new Date(t.due_at).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}
            </Link>
          ))}
          {!tasks?.length && (
            <p className="mt-3 text-sm">No follow-ups loaded.</p>
          )}
        </article>
      </div>
    </section>
  );
}
