// Automation administration API for Phase 4 Milestone 4
// Admin interface for managing automation rules and workflows

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

import {
  checkOverdueEnquiries,
  getActiveAlerts,
  resolveAlert,
  escalateAlert,
} from "@/lib/automation/overdue-alerts";

import {
  createSiteVisitReminder,
  getDueReminders,
  markReminderSent,
  cancelReminder,
  rescheduleReminder,
} from "@/lib/automation/site-visit-reminders";

import {
  processNewEnquiry,
  hasAutomationActivity,
} from "@/lib/automation/enquiry-automation";

import {
  assignEnquiry,
  getUnassignedEnquiries,
  getAssignmentHistory,
  type AssignmentMethod,
} from "@/lib/automation/lead-assignment";

import {
  createPostVisitFollowup,
  getPostVisitFollowupsDue,
  type VisitOutcome,
} from "@/lib/automation/post-visit-followups";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error";
}

import {
  getAutomationRules,
  executeRule,
  getExecutionHistory,
  createRule,
  toggleRule,
} from "@/lib/automation/administration";

// Validation schemas
const ruleCreationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(500),
  enabled: z.boolean().default(true),
  intervalMinutes: z.number().int().min(1).max(1440),
  retryPolicy: z.enum(["NONE", "EXPONENTIAL", "CONSTANT"]).default("NONE"),
  retryCount: z.number().int().min(0).max(10).default(0),
});

const reminderCreationSchema = z.object({
  visitId: z.string().uuid(),
  reminderIntervalMinutes: z.number().int().min(1).max(1440),
});

const alertConfigSchema = z.object({
  slaHours: z.number().int().min(1).max(168).default(24),
  escalationHours: z.number().int().min(1).max(336).default(48),
  maxAlertsPerEnquiry: z.number().int().min(1).max(10).default(1),
});

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get("action");

    if (action === "rules") {
      const rules = await getAutomationRules();
      return NextResponse.json({ rules });
    }

    if (action === "overdue") {
      const config = alertConfigSchema.parse({
        slaHours: Number(searchParams.get("slaHours")) || 24,
        escalationHours: Number(searchParams.get("escalationHours")) || 48,
        maxAlertsPerEnquiry: Number(searchParams.get("maxAlertsPerEnquiry")) || 1,
      });
      const alerts = await checkOverdueEnquiries(config);
      return NextResponse.json({ alerts });
    }

    if (action === "active-alerts") {
      const alerts = await getActiveAlerts();
      return NextResponse.json({ alerts });
    }

    if (action === "reminders-due") {
      const due = await getDueReminders();
      return NextResponse.json({ due });
    }

    if (action === "followups-due") {
      const due = await getPostVisitFollowupsDue();
      return NextResponse.json({ due });
    }

    if (action === "assignment-history") {
      const enquiryId = searchParams.get("enquiryId");
      if (!enquiryId) {
        return NextResponse.json({ error: "enquiryId parameter required" }, { status: 400 });
      }
      const history = await getAssignmentHistory(enquiryId);
      return NextResponse.json({ history });
    }

    if (action === "unassigned") {
      const enquiries = await getUnassignedEnquiries();
      return NextResponse.json({ enquiries });
    }

    if (action === "rules-history") {
      const ruleId = searchParams.get("ruleId");
      const limit = Number(searchParams.get("limit") || "20");
      const history = await getExecutionHistory(ruleId || "", limit);
      return NextResponse.json({ history });
    }

    // Default: return all stats
    const [rules, overdueAlerts, activeAlerts, dueReminders, dueFollowups, unassigned] = await Promise.all([
      getAutomationRules(),
      checkOverdueEnquiries(),
      getActiveAlerts(),
      getDueReminders(),
      getPostVisitFollowupsDue(),
      getUnassignedEnquiries(),
    ]);

    return NextResponse.json({
      rules,
      overdueAlerts,
      activeAlerts,
      dueReminders,
      dueFollowups,
      unassigned,
    });
  } catch (e: unknown) {
    console.error("Automation API error:", e);
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin.isAdmin) {
      return NextResponse.json({ error: "Administrator privileges required." }, { status: 401 });
    }

    const body = await request.json();
    const pathParts = request.nextUrl.pathname.split("/");
    const segment = pathParts[pathParts.length - 1];

    // Parse the action from body or path
    let action: string | undefined;

    // Try to determine action from body
    if (body && body.action) {
      action = body.action as string;
    } else if (body && body.ruleId) {
      action = "execute-rule";
    } else if (body && body.ruleName) {
      action = "create-rule";
    } else {
      // Default: try to parse from common actions
      if (body && "name" in body) {
        action = "create-rule";
      }
    }

    switch (action) {
      case "create-rule": {
        const result = ruleCreationSchema.safeParse(body);
        if (!result.success) {
          return NextResponse.json({ error: result.error.format() }, { status: 422 });
        }
        const rule = await createRule(
          result.data,
          admin.user!.id
        );
        return NextResponse.json({ rule });
      }

      case "toggle-rule": {
        if (!body?.ruleId) {
          return NextResponse.json({ error: "ruleId required" }, { status: 400 });
        }
        const rule = await toggleRule(body.ruleId, body.enabled);
        return NextResponse.json({ rule });
      }

      case "execute-rule": {
        if (!body?.ruleId) {
          return NextResponse.json({ error: "ruleId required" }, { status: 400 });
        }
        const result = await executeRule(body.ruleId);
        return NextResponse.json({ result });
      }

      case "create-reminder": {
        const result = reminderCreationSchema.safeParse(body);
        if (!result.success) {
          return NextResponse.json({ error: result.error.format() }, { status: 422 });
        }
        const reminder = await createSiteVisitReminder(
          result.data.visitId,
          { reminderIntervalMinutes: result.data.reminderIntervalMinutes }
        );
        return NextResponse.json({ reminder });
      }

      case "cancel-reminder": {
        if (!body?.reminderId) {
          return NextResponse.json({ error: "reminderId required" }, { status: 400 });
        }
        const reminder = await cancelReminder(body.reminderId, body.reason || "Admin cancelled");
        return NextResponse.json({ reminder });
      }

      case "reschedule-reminder": {
        if (!body?.reminderId || !body?.newIntervalMinutes) {
          return NextResponse.json({ error: "reminderId and newIntervalMinutes required" }, { status: 400 });
        }
        const { old: oldReminder, new: newReminder } = await rescheduleReminder(
          body.reminderId,
          body.newIntervalMinutes
        );
        return NextResponse.json({ old: oldReminder, new: newReminder });
      }

      case "mark-reminder-sent": {
        if (!body?.reminderId) {
          return NextResponse.json({ error: "reminderId required" }, { status: 400 });
        }
        const reminder = await markReminderSent(body.reminderId);
        return NextResponse.json({ reminder });
      }

      case "check-overdue": {
        const config = alertConfigSchema.safeParse({
          slaHours: body?.slaHours,
          escalationHours: body?.escalationHours,
          maxAlertsPerEnquiry: body?.maxAlertsPerEnquiry,
        });
        if (!config.success) {
          return NextResponse.json({ error: config.error.format() }, { status: 422 });
        }
        const alerts = await checkOverdueEnquiries(config.data);
        return NextResponse.json({ alerts });
      }

      case "resolve-alert": {
        if (!body?.alertId) {
          return NextResponse.json({ error: "alertId required" }, { status: 400 });
        }
        const resolved = await resolveAlert(body.alertId, admin.user!.id);
        return NextResponse.json({ resolved });
      }

      case "escalate-alert": {
        if (!body?.alertId) {
          return NextResponse.json({ error: "alertId required" }, { status: 400 });
        }
        const escalated = await escalateAlert(body.alertId, admin.user!.id);
        return NextResponse.json({ escalated });
      }

      case "process-enquiry": {
        if (!body?.enquiryId) {
          return NextResponse.json({ error: "enquiryId required" }, { status: 400 });
        }
        // Check if automation already run
        const alreadyRun = await hasAutomationActivity(body.enquiryId);
        if (alreadyRun) {
          return NextResponse.json({ alreadyRun, duplicate: true });
        }
        const result = await processNewEnquiry(body.enquiryId);
        return NextResponse.json({ result });
      }

      case "assign-lead": {
        if (!body?.enquiryId) {
          return NextResponse.json({ error: "enquiryId required" }, { status: 400 });
        }
        if (!body?.method) {
          return NextResponse.json({ error: "method required (MANUAL/RULE/BALANCED)" }, { status: 400 });
        }
        const result = await assignEnquiry(
          body.enquiryId,
          body.method as AssignmentMethod,
          body.ruleId
        );
        return NextResponse.json({ result });
      }

      case "create-followup": {
        if (!body?.visitId) {
          return NextResponse.json({ error: "visitId required" }, { status: 400 });
        }
        const result = await createPostVisitFollowup(
          body.visitId,
          {
            outcome: body.outcome as VisitOutcome,
            interestLevel: body.interestLevel,
            nextSteps: body.nextSteps,
            followupDueDays: body.followupDueDays,
          }
        );
        return NextResponse.json({ result });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e: unknown) {
    console.error("Automation API POST error:", e);
    return NextResponse.json({ error: errorMessage(e) }, { status: 500 });
  }
}