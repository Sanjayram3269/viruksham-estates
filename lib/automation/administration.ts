// Automation administration for Phase 4 Milestone 4
// Admin interface for managing automation rules
// Support: enable/disable rules, configurable intervals, execution history,
// success/failure status, retry where appropriate, audit trail

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  intervalMinutes: number;
  lastExecutedAt: string | null;
  executionCount: number;
  successCount: number;
  failureCount: number;
  retryPolicy: "NONE" | "EXPONENTIAL" | "CONSTANT";
  retryCount: number;
  createdAt: string;
  createdBy: string | null;
}

type RuleRow = {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
  interval_minutes: number;
  retry_policy: string;
  retry_count: number;
  last_executed_at: string | null;
  execution_count: number;
  success_count: number;
  failure_count: number;
  created_at: string;
  created_by: string | null;
};

function mapRule(row: RuleRow): AutomationRule {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    enabled: row.enabled,
    intervalMinutes: row.interval_minutes,
    lastExecutedAt: row.last_executed_at,
    executionCount: row.execution_count,
    successCount: row.success_count,
    failureCount: row.failure_count,
    retryPolicy: row.retry_policy as AutomationRule["retryPolicy"],
    retryCount: row.retry_count,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

/**
 * Get all automation rules
 */
export async function getAutomationRules(): Promise<AutomationRule[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("automation_rules")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Could not fetch automation rules");
  }

  return ((data || []) as RuleRow[]).map(mapRule);
}

/**
 * Execute a specific automation rule
 * Runs the operational automation worker and records success/failure counters.
 */
export async function executeRule(ruleId: string): Promise<{
  success: boolean;
  executions: number;
  errors: number;
}> {
  const adminSupa = createAdminClient();
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("automation_rules")
    .select("id, execution_count, success_count, failure_count")
    .eq("id", ruleId)
    .maybeSingle();

  if (!existing) {
    return { success: false, executions: 0, errors: 1 };
  }

  const { data: result, error } = await adminSupa.rpc("run_operational_automation");
  const success = !error;
  const now = new Date().toISOString();

  await supabase
    .from("automation_rules")
    .update({
      last_executed_at: now,
      execution_count: (existing.execution_count || 0) + 1,
      success_count: (existing.success_count || 0) + (success ? 1 : 0),
      failure_count: (existing.failure_count || 0) + (success ? 0 : 1),
    })
    .eq("id", ruleId);

  const { data: { user } } = await supabase.auth.getUser();
  await adminSupa.from("activity_logs").insert({
    actor_id: user?.id ?? null,
    action: "AUTOMATION_EXECUTION",
    target_table: "automation_rules",
    target_id: ruleId,
    metadata: { result: result ?? null, error: error?.message ?? null },
  });

  return {
    success,
    executions: success ? 1 : 0,
    errors: success ? 0 : 1,
  };
}

/**
 * Get execution history for a rule
 */
export async function getExecutionHistory(
  ruleId: string,
  limit: number = 20
): Promise<Array<{
  startedAt: string;
  completedAt: string | null;
  delivered: number;
  failed: number;
  error: string | null;
}>> {
  const supabase = await createClient();

  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(100, limit)) : 20;
  const { data, error } = await supabase
    .from("automation_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(safeLimit);

  if (error) {
    throw new Error("Could not fetch execution history");
  }

  return (data || []).map((run: {
    started_at: string;
    completed_at: string | null;
    delivered: number;
    failed: number;
  }) => ({
    startedAt: run.started_at,
    completedAt: run.completed_at,
    delivered: run.delivered,
    failed: run.failed,
    error: null,
  }));
}

/**
 * Create a new automation rule
 */
export async function createRule(
  ruleData: {
    name: string;
    description: string;
    enabled?: boolean;
    intervalMinutes: number;
    retryPolicy?: "NONE" | "EXPONENTIAL" | "CONSTANT";
    retryCount?: number;
  },
  createdBy: string
): Promise<AutomationRule> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("automation_rules")
    .insert({
      name: ruleData.name,
      description: ruleData.description,
      enabled: ruleData.enabled !== false,
      interval_minutes: ruleData.intervalMinutes,
      retry_policy: ruleData.retryPolicy || "NONE",
      retry_count: ruleData.retryCount || 0,
      created_by: createdBy,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error("Could not create automation rule");
  }

  return mapRule(data as RuleRow);
}

/**
 * Toggle rule enabled/disabled status
 */
export async function toggleRule(
  ruleId: string,
  enabled: boolean
): Promise<AutomationRule> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("automation_rules")
    .update({ enabled: Boolean(enabled) })
    .eq("id", ruleId)
    .select()
    .single();

  if (error || !data) {
    throw new Error("Could not toggle rule status");
  }

  return mapRule(data as RuleRow);
}
