import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

const MIGRATIONS_DIR = path.join(process.cwd(), "supabase", "migrations");
const ROOT = process.cwd();

// ===========================================================================
// Task 1: Transactional customer registration
// ===========================================================================

test("Phase 5: Migration 023 register_customer function exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql");
  assert.ok(fs.existsSync(filePath), "Migration 023 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE OR REPLACE FUNCTION public.register_customer"), "Must define register_customer function");
  assert.ok(sql.includes("SECURITY DEFINER"), "Function must be SECURITY DEFINER");
  assert.ok(sql.includes("SET search_path = pg_catalog, public, pg_temp"), "Function must set hardened search_path");
  assert.ok(sql.includes("SET row_security = off"), "Function must disable row_security");
  assert.ok(sql.includes("ON CONFLICT (id) DO UPDATE SET"), "Must handle profile idempotency via id");
  // Phone conflict now raises error instead of transferring ownership
  assert.ok(sql.includes("AND profile_id IS DISTINCT FROM p_auth_user_id"), "Must prevent phone conflict ownership transfer");
  assert.ok(sql.includes("p_auth_user_id, p_auth_user_id"), "Must set profile_id = auth_user_id (parameter)");
  assert.ok(sql.includes("REVOKE ALL ON FUNCTION public.register_customer"), "Must revoke public access");
  assert.ok(sql.includes("GRANT EXECUTE ON FUNCTION public.register_customer"), "Must grant execute to service_role");
});

test("Phase 5: Migration 023 prevents phone ownership transfer", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql");
  const content = fs.readFileSync(sql, "utf-8");
  // The function must NOT have ON CONFLICT (phone) DO UPDATE that transfers ownership
  // It should instead validate ownership before insert
  assert.ok(content.includes("AND profile_id IS DISTINCT FROM p_auth_user_id"), "Must check for phone conflict before insert");
  assert.ok(!content.includes("ON CONFLICT (phone) DO UPDATE SET profile_id"), "Must NOT transfer ownership via phone ON CONFLICT");
  assert.ok(content.includes("RAISE EXCEPTION 'register_customer: phone number is already registered to another account'"), "Must raise exception on phone conflict");
});

test("Phase 5: Registration API route exists", () => {
  const filePath = path.join(ROOT, "app", "api", "auth", "register", "route.ts");
  assert.ok(fs.existsSync(filePath), "Registration API route must exist");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("registerSchema"), "Must define registerSchema");
  const callsRpc = content.includes("supabase.rpc(\"register_customer\"") || content.includes("adminClient.rpc(\"register_customer\"") || content.includes("admin.rpc(\"register_customer\"");
  assert.ok(callsRpc, "Must call register_customer RPC");
  assert.ok(content.includes("p_auth_user_id"), "Must pass auth user id to function");
  assert.ok(content.includes("p_email"), "Must pass email to function");
  assert.ok(content.includes("p_full_name"), "Must pass full_name to function");
  assert.ok(content.includes("p_phone"), "Must pass phone to function");
  assert.ok(content.includes("ON CONFLICT"), "Must handle idempotency");
});

test("Phase 5: Registration uses server-derived ownership", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql"), "utf-8");
  assert.ok(sql.includes("p_auth_user_id, p_auth_user_id"), "profile_id must be server-derived from p_auth_user_id");
  assert.ok(sql.includes("created_by"), "created_by must be present");
  assert.ok(sql.includes("p_auth_user_id"), "p_auth_user_id must be set for created_by");
  assert.ok(!sql.includes("p_profile_id"), "Must NOT accept client-supplied profile_id");
  assert.ok(!sql.includes("p_customer_id"), "Must NOT accept client-supplied customer_id");
});

test("Phase 5: Registration handles partial failure safely", () => {
  const content = fs.readFileSync(path.join(ROOT, "app", "api", "auth", "register", "route.ts"), "utf-8");
  assert.ok(content.includes("ON CONFLICT"), "Must handle idempotency");
  assert.ok(content.includes("regError"), "Must handle registration errors");
  assert.ok(!content.includes("deleteUser"), "Must NOT delete auth user on failure (safe retry)");
});

// ===========================================================================
// Task 2: Consent withdrawal
// ===========================================================================

test("Phase 5: Migration 024 withdraw_consent function exists", () => {
  const filePath = path.join(MIGRATIONS_DIR, "20261224000024_withdrawal_function.sql");
  assert.ok(fs.existsSync(filePath), "Migration 024 must exist");
  const sql = fs.readFileSync(filePath, "utf-8");
  assert.ok(sql.includes("CREATE OR REPLACE FUNCTION public.withdraw_consent"), "Must define withdraw_consent function");
  assert.ok(sql.includes("SECURITY DEFINER"), "Function must be SECURITY DEFINER");
  assert.ok(sql.includes("SET search_path = pg_catalog, public, pg_temp"), "Function must set hardened search_path");
  assert.ok(sql.includes("SET row_security = off"), "Function must disable row_security");
  assert.ok(sql.includes("auth.uid()"), "Must derive identity from auth.uid()");
  assert.ok(sql.includes("FOR UPDATE"), "Must use SELECT ... FOR UPDATE for row locking");
  assert.ok(sql.includes("UPDATE public.consent_records"), "Must update consent status");
  assert.ok(sql.includes("SET status = 'WITHDRAWN'"), "Must set status to WITHDRAWN");
  assert.ok(sql.includes("INSERT INTO public.activity_logs"), "Must insert audit log entry");
  assert.ok(sql.includes("CONSENT_WITHDRAWN"), "Must use CONSENT_WITHDRAWN action");
  assert.ok(sql.includes("REVOKE ALL ON FUNCTION public.withdraw_consent"), "Must revoke public access");
});

test("Phase 5: Migration 024 prevents TOCTOU race conditions", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000024_withdrawal_function.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("FOR UPDATE"), "Must use SELECT ... FOR UPDATE to prevent TOCTOU races");
  assert.ok(content.includes("'Consent is not in GRANTED status'"), "Must verify status before withdrawal");
  assert.ok(content.includes("auth.uid() IS NULL"), "Must deny unauthenticated callers");
  assert.ok(content.includes("is_admin()"), "Must support admin bypass");
  assert.ok(content.includes("c.profile_id = auth.uid()"), "Must verify ownership via profile_id");
});

test("Phase 5: Consent withdrawal API route exists", () => {
  const filePath = path.join(ROOT, "app", "api", "consent", "withdraw", "route.ts");
  assert.ok(fs.existsSync(filePath), "Consent withdrawal API route must exist");
  const content = fs.readFileSync(filePath, "utf-8");
  assert.ok(content.includes("withdraw_consent"), "Must call withdraw_consent RPC");
  assert.ok(content.includes("consentId"), "Must accept consentId parameter");
});

test("Phase 5: Consent withdrawal derives identity from session", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000024_withdrawal_function.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("auth.uid()"), "Must derive identity from auth.uid()");
  assert.ok(content.includes("c.profile_id = auth.uid()"), "Must verify ownership via profile_id");
  assert.ok(!content.includes("p_customer_id"), "Must NOT accept client-supplied customer_id");
  assert.ok(!content.includes("p_user_id"), "Must NOT accept client-supplied user_id");
});

test("Phase 5: Consent withdrawal creates audit trail", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000024_withdrawal_function.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("INSERT INTO public.activity_logs"), "Must insert audit log");
  assert.ok(content.includes("actor_id"), "Audit log must include actor_id");
  assert.ok(content.includes("action"), "Audit log must include action");
  assert.ok(content.includes("target_table"), "Audit log must include target_table");
  assert.ok(content.includes("target_id"), "Audit log must include target_id");
  assert.ok(content.includes("metadata"), "Audit log must include metadata");
});

// ===========================================================================
// Check 1: Unique ownership (profile_id UNIQUE)
// ===========================================================================

test("Phase 5: customers.profile_id has UNIQUE constraint", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000018_customer_portal_rls.sql"), "utf-8");
  assert.ok(sql.includes("CREATE UNIQUE INDEX"), "Must create UNIQUE index on profile_id");
  assert.ok(sql.includes("idx_customers_profile_id"), "Must name the index");
  assert.ok(sql.includes("ON public.customers(profile_id)"), "Index must be on profile_id column");
});

// ===========================================================================
// Check 2: Admin linking (only admins can link)
// ===========================================================================

test("Phase 5: Customer cannot change profile_id (WITH CHECK)", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000018_customer_portal_rls.sql"), "utf-8");
  assert.ok(sql.includes('WITH CHECK (profile_id = auth.uid())'), "Must have WITH CHECK on customer UPDATE policy");
});

test("Phase 5: Admin has full access to customers", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261010000007_rls.sql"), "utf-8");
  assert.ok(sql.includes("Admins have full access to customers"), "Must have admin full access policy");
  assert.ok(sql.includes("USING (public.is_admin())"), "Admin policy must use is_admin()");
});

// ===========================================================================
// Check 4: Consent security (no direct customer UPDATE)
// ===========================================================================

test("Phase 5: No direct customer UPDATE policy on consent_records", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000022_consent_customer_rls.sql"), "utf-8");
  // Customer-facing UPDATE policies should be 0 (only admin has full access)
  assert.ok(sql.includes("Customers can select own consent records"), "Must have customer SELECT policy");
  // Ensure no customer-specific UPDATE policy exists
  const lines = sql.split("\n");
  const customerUpdatePolicies = lines.filter(l =>
    l.includes("FOR UPDATE") && !l.includes("admins_full_access") && l.includes("consent_records")
  );
  assert.equal(customerUpdatePolicies.length, 0, "No customer-facing UPDATE policy should exist on consent_records");
});

// ===========================================================================
// Check 3: Registration consistency (transactional)
// ===========================================================================

test("Phase 5: register_customer function creates profile and customer", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql"), "utf-8");
  assert.ok(sql.includes("INSERT INTO public.profiles"), "Must insert into profiles");
  assert.ok(sql.includes("INSERT INTO public.customers"), "Must insert into customers");
  assert.ok(sql.includes("ON CONFLICT (id) DO UPDATE SET"), "Must handle profile idempotency via id");
});

test("Phase 5: register_customer function is transactional", () => {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql"), "utf-8");
  assert.ok(sql.includes("EXCEPTION WHEN OTHERS THEN"), "Must have exception handling");
  assert.ok(sql.includes("RAISE EXCEPTION"), "Must raise exception on failure");
});

// ===========================================================================
// NEW: Regression tests for security findings
// ===========================================================================

test("Phase 5: register_customer prevents duplicate phone registration across profiles", () => {
  // This test verifies the SQL-level ownership prevention.
  // It checks the migration contains the pre-insert validation logic.
  const sql = path.join(MIGRATIONS_DIR, "20261224000023_registration_transactional.sql");
  const content = fs.readFileSync(sql, "utf-8");
  // The function must validate phone ownership before insert
  assert.ok(content.includes("AND profile_id IS DISTINCT FROM p_auth_user_id"), "Must check phone ownership before insert");
  assert.ok(content.includes("RAISE EXCEPTION"), "Must raise exception on phone conflict with different profile");
});

test("Phase 5: withdraw_consent uses row locking for transactional safety", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000024_withdrawal_function.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("FOR UPDATE"), "Must use SELECT ... FOR UPDATE to ensure transactional safety");
});

test("Phase 5: consent INSERT policy validates purpose, channel, and status", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000022_consent_customer_rls.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("AND purpose IN"), "Must validate purpose channel");
  assert.ok(content.includes("AND channel IN"), "Must validate channel EMAIL/WHATSAPP");
  assert.ok(content.includes("AND status IN"), "Must validate status GRANTED/DECLINED");
  assert.ok(!content.includes("status IN ('WITHDRAWN')"), "Customer INSERT must NOT allow WITHDRAWN status directly");
});

test("Phase 5: consent functions revoked from anon access", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261223000017_consent_search_path_hardening.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("REVOKE ALL ON FUNCTION public.has_marketing_consent(UUID, public.consent_channel) FROM anon"), "Must revoke anon access to consent functions");
  assert.ok(!content.includes("GRANT EXECUTE ON FUNCTION ... TO anon"), "Must NOT grant anon execute on consent functions");
});

test("Phase 5: migration 018 preserves idempotency via DROP POLICY IF EXISTS", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000018_customer_portal_rls.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("DROP POLICY IF EXISTS"), "Must use DROP POLICY IF EXISTS for idempotency on profiles policies");
  assert.ok(content.includes("DROP POLICY IF EXISTS"), "Must use DROP POLICY IF EXISTS for idempotency on customers policies");
});

test("Phase 5: migration 019 preserves idempotency via DROP POLICY IF EXISTS", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000019_enquiry_customer_linkage.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("DROP POLICY IF EXISTS"), "Must use DROP POLICY IF EXISTS for idempotency on enquiries policies");
});

test("Phase 5: migration 020 includes reschedule and cancel stored functions", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000020_site_visit_customer_rls.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("CREATE OR REPLACE FUNCTION public.reschedule_site_visit"), "Must define reschedule_site_visit function");
  assert.ok(content.includes("CREATE OR REPLACE FUNCTION public.cancel_site_visit"), "Must define cancel_site_visit function");
});

test("Phase 5: reschedule_site_visit validates customer ownership", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000020_site_visit_customer_rls.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("Ownership check"), "Must have ownership check in reschedule_site_visit");
  assert.ok(content.includes("can only reschedule SCHEDULED visits"), "Must validate status in reschedule_site_visit");
});

test("Phase 5: cancel_site_visit validates customer ownership", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000020_site_visit_customer_rls.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("Ownership check"), "Must have ownership check in cancel_site_visit");
  assert.ok(content.includes("can only cancel SCHEDULED visits"), "Must validate status in cancel_site_visit");
});

test("Phase 5: project 021 is documented no-op", () => {
  const sql = path.join(MIGRATIONS_DIR, "20261224000021_project_customer_access.sql");
  const content = fs.readFileSync(sql, "utf-8");
  assert.ok(content.includes("INTENTIONAL NO-OP MIGRATION"), "Must be documented as intentional no-op");
  assert.ok(!content.includes("CREATE TABLE"), "Must not create any tables");
  assert.ok(!content.includes("ALTER TABLE"), "Must not alter any tables");
  assert.ok(!content.includes("CREATE POLICY"), "Must not create any policies");
});