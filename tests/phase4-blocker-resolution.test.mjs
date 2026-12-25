import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHmac } from "node:crypto";
import { test } from "node:test";

const MIGRATIONS_DIR = path.join(process.cwd(), "supabase", "migrations");

// Test 1: Migration files exist
test("Phase 4: Migration 011 site_visit_reminders exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000011_site_visit_reminders.sql");
  assert.ok(fs.existsSync(filePath), "Migration 011 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE TABLE public.site_visit_reminders"), "Must create site_visit_reminders table");
  assert.ok(sql.includes("increment_sent_count"), "Must define increment_sent_count function");
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"), "Must enable RLS");
});

test("Phase 4: Migration 012 lead_alerts exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000012_lead_alerts.sql");
  assert.ok(fs.existsSync(filePath), "Migration 012 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE TABLE public.lead_alerts"), "Must create lead_alerts table");
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"), "Must enable RLS");
});

test("Phase 4: Migration 013 site_visit_outcomes exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000013_site_visit_outcomes.sql");
  assert.ok(fs.existsSync(filePath), "Migration 013 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE TABLE public.site_visit_outcomes"), "Must create site_visit_outcomes table");
  assert.ok(sql.includes("UNIQUE (visit_id)"), "Must have unique constraint on visit_id");
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"), "Must enable RLS");
});

test("Phase 4: Migration 014 assignment_rules exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000014_assignment_rules.sql");
  assert.ok(fs.existsSync(filePath), "Migration 014 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE TABLE public.assignment_rules"), "Must create assignment_rules table");
  assert.ok(sql.includes("condition_jsonb"), "Must use condition_jsonb column (not condition function)");
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"), "Must enable RLS");
});

test("Phase 4: Migration 015 notification_jobs extensions exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000015_notification_jobs_extensions.sql");
  assert.ok(fs.existsSync(filePath), "Migration 015 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("processing_started_at"), "Must add processing_started_at column");
  assert.ok(sql.includes("consent_checked"), "Must add consent_checked column");
  assert.ok(sql.includes("provider_message_id"), "Must add provider_message_id column");
  assert.ok(sql.includes("metadata"), "Must add metadata column");
  assert.ok(sql.includes("channel"), "Must add channel column");
});

test("Phase 4: Migration 016 webhook_events exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000016_webhook_events.sql");
  assert.ok(fs.existsSync(filePath), "Migration 016 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE TABLE public.webhook_events"), "Must create webhook_events table");
  assert.ok(sql.includes("UNIQUE (provider, event_id)"), "Must have unique constraint for replay protection");
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"), "Must enable RLS");
});

// Test: Atomic reminder counter RPC
test("Phase 4: increment_sent_count uses atomic UPDATE RETURNING", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261223000011_site_visit_reminders.sql");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("UPDATE public.site_visit_reminders"), "Must UPDATE the table");
  assert.ok(sql.includes("RETURNING sent_count INTO new_count"), "Must use RETURNING for atomic count");
  assert.ok(sql.includes("sent_count = sent_count + 1"), "Must increment atomically");
});

// Test: Worker auth still uses Bearer only
test("Phase 4: Worker auth uses Bearer token only", () => {
  const filePath = path.join(process.cwd(), "app", "api", "notifications", "worker", "route.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("verifyToken"), "Must use verifyToken function");
  assert.ok(!content.includes("?secret="), "Must not accept query param secret");
  assert.ok(!content.includes("x-vercel-cron"), "Must not trust x-vercel-cron header");
});

// Test: Assignment rules use server-side evaluation
test("Phase 4: evaluateRuleCondition function exists", () => {
  const filePath = path.join(process.cwd(), "lib", "automation", "lead-assignment.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("export function evaluateRuleCondition"), "Must export evaluateRuleCondition");
  assert.ok(content.includes("condition_jsonb"), "Must reference condition_jsonb column");
  assert.ok(content.includes("evaluateAllRules"), "Must export evaluateAllRules");
});

// Test: Webhook replay protection
test("Phase 4: Resend webhook has replay protection", () => {
  const filePath = path.join(process.cwd(), "app", "api", "webhooks", "resend", "route.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("webhook_events"), "Must check webhook_events table");
  assert.ok(content.includes("RESEND"), "Must use RESEND provider identifier");
});

// Test: WhatsApp webhook has replay protection
test("Phase 4: WhatsApp webhook has replay protection", () => {
  const filePath = path.join(process.cwd(), "app", "api", "webhooks", "whatsapp", "route.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("webhook_events"), "Must check webhook_events table");
  assert.ok(content.includes("META_WHATSAPP"), "Must use META_WHATSAPP provider identifier");
});

// Test: Worker has stale job recovery
test("Phase 4: Worker has stale job recovery", () => {
  const filePath = path.join(process.cwd(), "lib", "notifications", "worker.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("recoverStaleJobs"), "Must implement recoverStaleJobs");
  assert.ok(content.includes("STALE_PROCESSING_THRESHOLD_MS"), "Must define stale threshold");
});

// Test: Worker has idempotency check
test("Phase 4: Worker has idempotency check", () => {
  const filePath = path.join(process.cwd(), "lib", "notifications", "worker.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("Job already delivered (idempotency check)"), "Must check if job already delivered");
});

// Test: Communication Center purpose is server-determined
test("Phase 4: Communication Center purpose is server-determined", () => {
  const filePath = path.join(process.cwd(), "app", "api", "admin", "communication", "route.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(!content.includes("purpose: z.enum"), "Must not accept purpose from user input");
  assert.ok(content.includes("Determine purpose server-side"), "Must determine purpose server-side");
});

// Test: markReminderSent no longer has client-side fallback
test("Phase 4: markReminderSent has no client-side fallback", () => {
  const filePath = path.join(process.cwd(), "lib", "automation", "site-visit-reminders.ts");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(!content.includes("Fallback: client-side increment"), "Must not have client-side fallback");
  assert.ok(content.includes("increment_sent_count"), "Must use increment_sent_count RPC");
});

// ============= Resend adapter fail-closed tests =============

// Test: Route rejects when secret missing (file content check)
test("Phase 4: Resend webhook route rejects when secret missing", () => {
  const routePath = path.join(process.cwd(), "app", "api", "webhooks", "resend", "route.ts");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("if (!process.env.RESEND_WEBHOOK_SECRET)"), "Route must check for secret");
  assert.ok(content.includes("401"), "Route must return 401 when secret missing");
});

// Test: Route rejects when missing signature (file content check)
test("Phase 4: Resend webhook route rejects when missing signature", () => {
  const routePath = path.join(process.cwd(), "app", "api", "webhooks", "resend", "route.ts");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("if (!signature)"), "Route must check for signature");
  assert.ok(content.includes("401"), "Route must return 401 when signature missing");
});

// Test: Route rejects when invalid signature (file content check)
test("Phase 4: Resend webhook route rejects when invalid signature", () => {
  const routePath = path.join(process.cwd(), "app", "api", "webhooks", "resend", "route.ts");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("safeEqual(expected, signature)"), "Route must verify signature with a timing-safe compare");
  assert.ok(content.includes("401"), "Route must return 401 when signature invalid");
});

// Test: Adapter verifyWebhookSignature returns false when secret missing (code pattern check)
test("Phase 4: Resend adapter verifyWebhookSignature pattern returns false when secret missing", () => {
  const routePath = path.join(process.cwd(), "lib", "notifications", "providers", "resend-email.ts");
  const content = fs.readFileSync(routePath, "utf-8");
  assert.ok(content.includes("if (!process.env.RESEND_WEBHOOK_SECRET)"), "Adapter must check for secret");
  assert.ok(content.includes("return false"), "Adapter must return false when secret missing");
});

// Test: Adapter verifyWebhookSignature rejects an invalid signature (behavior check)
test("Phase 4: Resend adapter verifyWebhookSignature pattern returns false when invalid signature", async () => {
  process.env.RESEND_WEBHOOK_SECRET = "test_resend_webhook_secret";
  try {
    const { verifyWebhookSignature } = await import("../lib/notifications/providers/resend-email.ts");
    assert.equal(verifyWebhookSignature("{}", "sha256=invalid"), false, "Adapter must reject an invalid signature");
  } finally {
    delete process.env.RESEND_WEBHOOK_SECRET;
  }
});

// Test: Adapter verifyWebhookSignature accepts a valid signature (behavior check)
test("Phase 4: Resend adapter verifyWebhookSignature pattern returns true when valid", async () => {
  process.env.RESEND_WEBHOOK_SECRET = "test_resend_webhook_secret";
  try {
    const { verifyWebhookSignature } = await import("../lib/notifications/providers/resend-email.ts");
    const payload = JSON.stringify({ type: "email.delivered" });
    const signature = "sha256=" + createHmac("sha256", process.env.RESEND_WEBHOOK_SECRET).update(payload).digest("base64");
    assert.equal(verifyWebhookSignature(payload, signature), true, "Adapter must accept a valid signature");
  } finally {
    delete process.env.RESEND_WEBHOOK_SECRET;
  }
});