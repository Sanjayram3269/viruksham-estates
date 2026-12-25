import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/auth/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const supabase = await createClient();

    const startParam = request.nextUrl.searchParams.get("start");
    const endParam = request.nextUrl.searchParams.get("end");
    const start = startParam ? new Date(startParam) : null;
    const end = endParam ? new Date(endParam) : null;

    // Fetch all data in parallel
    const [
      enquiriesRes,
      customersRes,
      visitsRes,
      salesRes,
      followupsRes,
      tasksRes,
    ] = await Promise.all([
      supabase.from("enquiries").select("id, status, created_at, priority, assigned_to, source_category, utm_campaign, project_slug").gte("created_at", start ? start.toISOString() : "1970-01-01").lte("created_at", end ? end.toISOString() : "2099-12-31"),
      supabase.from("customers").select("id, created_at").gte("created_at", start ? start.toISOString() : "1970-01-01").lte("created_at", end ? end.toISOString() : "2099-12-31"),
      supabase.from("site_visits").select("id, status, scheduled_at").gte("scheduled_at", start ? start.toISOString() : "1970-01-01").lte("scheduled_at", end ? end.toISOString() : "2099-12-31"),
      supabase.from("sales").select("id, stage, agreed_price, created_at").gte("created_at", start ? start.toISOString() : "1970-01-01").lte("created_at", end ? end.toISOString() : "2099-12-31"),
      supabase.from("followups").select("id, status, due_date, assigned_to").gte("due_date", start ? start.toISOString() : "1970-01-01").lte("due_date", end ? end.toISOString() : "2099-12-31"),
      supabase.from("enquiry_tasks").select("id, status, due_at, assigned_to").gte("due_at", start ? start.toISOString() : "1970-01-01").lte("due_at", end ? end.toISOString() : "2099-12-31"),
    ]);

    const enquiries = enquiriesRes.data || [];
    const customers = customersRes.data || [];
    const visits = visitsRes.data || [];
    const sales = salesRes.data || [];
    const followups = followupsRes.data || [];
    const tasks = tasksRes.data || [];

    // Enquiries metrics
    const totalEnquiries = enquiries.length;
    const qualifiedLeads = enquiries.filter((e) => e.status === "QUALIFIED").length;
    const convertedLeads = enquiries.filter((e) => e.status === "CONVERTED").length;

    // Source attribution breakdown
    const enquiriesBySource: Record<string, number> = {};
    const enquiriesByCampaign: Record<string, number> = {};
    const enquiriesByProject: Record<string, number> = {};
    const enquiriesByType: Record<string, number> = {};
    enquiries.forEach((e) => {
      const source = e.source_category || "UNKNOWN";
      enquiriesBySource[source] = (enquiriesBySource[source] || 0) + 1;
      const campaign = e.utm_campaign || "none";
      enquiriesByCampaign[campaign] = (enquiriesByCampaign[campaign] || 0) + 1;
      const project = e.project_slug || "general";
      enquiriesByProject[project] = (enquiriesByProject[project] || 0) + 1;
    });

    // Customer metrics
    const totalCustomers = customers.length;

    // Visit metrics
    const upcomingVisits = visits.filter((v) => v.status === "SCHEDULED").length;
    const completedVisits = visits.filter((v) => v.status === "COMPLETED").length;
    const cancelledVisits = visits.filter((v) => v.status === "CANCELLED").length;
    const noShowVisits = visits.filter((v) => v.status === "NO_SHOW").length;

    // Sales metrics
    const totalOpportunities = sales.length;
    const wonSales = sales.filter((s) => s.stage === "CLOSED_WON").length;
    const lostSales = sales.filter((s) => s.stage === "CLOSED_LOST").length;
    const openOpportunities = sales.filter((s) => !["CLOSED_WON", "CLOSED_LOST"].includes(s.stage)).length;

    // Opportunities by stage
    const opportunitiesByStage: Record<string, number> = {};
    sales.forEach((s) => {
      opportunitiesByStage[s.stage] = (opportunitiesByStage[s.stage] || 0) + 1;
    });

    // Follow-up metrics
    const pendingFollowups = followups.filter((f) => f.status === "PENDING").length;
    const completedFollowups = followups.filter((f) => f.status === "COMPLETED").length;
    const overdueFollowups = followups.filter((f) => f.status === "PENDING" && new Date(f.due_date) < new Date()).length;

    // Task metrics (enquiry_tasks)
    const pendingTasks = tasks.filter((t) => t.status === "PENDING").length;
    const completedTasks = tasks.filter((t) => t.status === "COMPLETED").length;
    const overdueTasks = tasks.filter((t) => t.status === "PENDING" && new Date(t.due_at) < new Date()).length;

    // Team workload
    const workloadByAssignee: Record<string, number> = {};
    enquiries.forEach((e) => {
      if (e.assigned_to) {
        workloadByAssignee[e.assigned_to] = (workloadByAssignee[e.assigned_to] || 0) + 1;
      }
    });
    followups.forEach((f) => {
      if (f.assigned_to) {
        workloadByAssignee[f.assigned_to] = (workloadByAssignee[f.assigned_to] || 0) + 1;
      }
    });

    return NextResponse.json({
      enquiries: {
        total: totalEnquiries,
        qualified: qualifiedLeads,
        converted: convertedLeads,
        conversionRate: totalEnquiries > 0 ? (convertedLeads / totalEnquiries * 100).toFixed(1) : "0.0",
      },
      attribution: {
        bySource: enquiriesBySource,
        byCampaign: enquiriesByCampaign,
        byProject: enquiriesByProject,
      },
      customers: {
        total: totalCustomers,
      },
      visits: {
        upcoming: upcomingVisits,
        completed: completedVisits,
        cancelled: cancelledVisits,
        noShow: noShowVisits,
        total: visits.length,
      },
      sales: {
        total: totalOpportunities,
        won: wonSales,
        lost: lostSales,
        open: openOpportunities,
        byStage: opportunitiesByStage,
      },
      followups: {
        pending: pendingFollowups,
        completed: completedFollowups,
        overdue: overdueFollowups,
        total: followups.length,
      },
      tasks: {
        pending: pendingTasks,
        completed: completedTasks,
        overdue: overdueTasks,
        total: tasks.length,
      },
      workload: workloadByAssignee,
    });
  } catch {
    return NextResponse.json({ error: "Could not load analytics." }, { status: 500 });
  }
}
