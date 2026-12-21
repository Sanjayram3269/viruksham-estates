/**
 * Administrator login flow unit tests.
 * Run: node --experimental-strip-types --test tests/admin-login.test.mjs
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  executeAdminLogin,
  classifySignInError,
  isAuthSessionMissingError,
  ADMIN_LOGIN_ERROR_MESSAGES,
} from "../lib/auth/login.ts";
import { withTimeout, isTimeoutError } from "../lib/auth/timeout.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const USER_ID = "11111111-2222-3333-4444-555555555555";

function fakeSupabase({
  signInResult = { data: { user: { id: USER_ID, email: "person@example.invalid" } }, error: null },
  profileResult = { data: { role: "admin" }, error: null },
  signOutResult = { error: null },
  signInImpl,
  profileImpl,
  signOutImpl,
} = {}) {
  const calls = { signOut: 0, eq: null, table: null, select: null };
  return {
    calls,
    auth: {
      signInWithPassword: (credentials) =>
        signInImpl ? signInImpl(credentials, calls) : Promise.resolve(signInResult),
      signOut: () => {
        calls.signOut += 1;
        return signOutImpl ? signOutImpl(calls) : Promise.resolve(signOutResult);
      },
    },
    from(table) {
      calls.table = table;
      return {
        select(columns) {
          calls.select = columns;
          return {
            eq(column, value) {
              calls.eq = { column, value };
              return {
                maybeSingle: () =>
                  profileImpl ? profileImpl({ table, columns, column, value }, calls) : Promise.resolve(profileResult),
              };
            },
          };
        },
      };
    },
  };
}

describe("[ADMIN LOGIN] Valid administrator sign-in", () => {
  test("admin role signs in, matches profiles.id to the user UUID, and does not sign out", async () => {
    const supabase = fakeSupabase({ profileResult: { data: { role: "admin" }, error: null } });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, true);
    assert.equal(result.role, "admin");
    assert.equal(result.user.id, USER_ID);
    assert.equal(supabase.calls.signOut, 0);
    assert.equal(supabase.calls.table, "profiles");
    assert.deepEqual(supabase.calls.eq, { column: "id", value: USER_ID });
  });

  test("superadmin role is recognized as an administrator", async () => {
    const supabase = fakeSupabase({ profileResult: { data: { role: "superadmin" }, error: null } });
    const result = await executeAdminLogin(supabase, { email: "owner@example.invalid", password: "good" });

    assert.equal(result.ok, true);
    assert.equal(result.role, "superadmin");
    assert.equal(supabase.calls.signOut, 0);
  });

  test("email that looks like an admin address is denied when profile role is not admin", async () => {
    const supabase = fakeSupabase({
      signInResult: { data: { user: { id: USER_ID, email: "admin@virukshamestates.com" } }, error: null },
      profileResult: { data: { role: "user" }, error: null },
    });
    const result = await executeAdminLogin(supabase, { email: "admin@virukshamestates.com", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "not_admin");
    assert.match(result.message, /does not hold administrator privileges/);
    assert.equal(supabase.calls.signOut, 1);
  });
});

describe("[ADMIN LOGIN] Failure cases are distinct and bounded", () => {
  test("invalid password returns a clear invalid-credentials error", async () => {
    const supabase = fakeSupabase({
      signInResult: {
        data: { user: null },
        error: { message: "Invalid login credentials", status: 400, code: "invalid_credentials" },
      },
    });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "wrong" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "invalid_credentials");
    assert.match(result.message, /Incorrect email or password/);
    assert.equal(supabase.calls.signOut, 0);
    assert.equal(supabase.calls.table, null);
  });

  test("network failure during sign-in returns a network error message", async () => {
    const supabase = fakeSupabase({
      signInImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "network");
    assert.match(result.message, /Cannot reach the authentication service/);
  });

  test("hanging sign-in request times out instead of loading forever", async () => {
    const supabase = fakeSupabase({
      signInImpl: () => new Promise(() => {}),
    });
    const started = Date.now();
    const result = await executeAdminLogin(
      supabase,
      { email: "person@example.invalid", password: "good" },
      { timeoutMs: 60 },
    );

    assert.equal(result.ok, false);
    assert.equal(result.code, "timeout");
    assert.match(result.message, /timed out/);
    assert.ok(Date.now() - started < 1000, "login must settle at the timeout");
  });

  test("hanging profile lookup times out, signs out, and reports timeout", async () => {
    const supabase = fakeSupabase({
      profileImpl: () => new Promise(() => {}),
    });
    const result = await executeAdminLogin(
      supabase,
      { email: "person@example.invalid", password: "good" },
      { timeoutMs: 60 },
    );

    assert.equal(result.ok, false);
    assert.equal(result.code, "timeout");
    assert.equal(supabase.calls.signOut, 1);
  });

  test("missing profile (no row, no error) returns missing_profile and signs out", async () => {
    const supabase = fakeSupabase({ profileResult: { data: null, error: null } });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "missing_profile");
    assert.match(result.message, /No administrator profile is linked to this account/);
    assert.equal(supabase.calls.signOut, 1);
  });

  test("missing profile (PGRST116) returns missing_profile", async () => {
    const supabase = fakeSupabase({
      profileResult: { data: null, error: { code: "PGRST116", message: "0 rows" } },
    });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "missing_profile");
    assert.equal(supabase.calls.signOut, 1);
  });

  test("profile RLS/network error returns profile_lookup_failed, not access denied", async () => {
    const supabase = fakeSupabase({
      profileResult: { data: null, error: { message: "permission denied for table profiles", code: "42501" } },
    });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "profile_lookup_failed");
    assert.match(result.message, /could not be verified/);
    assert.equal(supabase.calls.signOut, 1);
  });

  test("network failure during profile lookup returns network message", async () => {
    const supabase = fakeSupabase({
      profileImpl: async () => {
        throw new TypeError("fetch failed");
      },
    });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "network");
    assert.equal(supabase.calls.signOut, 1);
  });

  test("insufficient role returns not_admin and signs out", async () => {
    const supabase = fakeSupabase({ profileResult: { data: { role: "editor" }, error: null } });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "not_admin");
    assert.equal(supabase.calls.signOut, 1);
  });

  test("a hanging sign-out during cleanup cannot hang the failure result", async () => {
    const supabase = fakeSupabase({
      profileResult: { data: null, error: null },
      signOutImpl: () => new Promise(() => {}),
    });
    const started = Date.now();
    const result = await executeAdminLogin(
      supabase,
      { email: "person@example.invalid", password: "good" },
      { timeoutMs: 60 },
    );

    assert.equal(result.ok, false);
    assert.equal(result.code, "missing_profile");
    assert.ok(Date.now() - started < 2000);
  });

  test("no user returned without error is treated as an error, not success", async () => {
    const supabase = fakeSupabase({ signInResult: { data: { user: null }, error: null } });
    const result = await executeAdminLogin(supabase, { email: "person@example.invalid", password: "good" });

    assert.equal(result.ok, false);
    assert.equal(result.code, "unexpected");
    assert.equal(supabase.calls.table, null);
  });
});

describe("[ADMIN LOGIN] Error classification and helper safety", () => {
  test("missing-session errors are distinguished from service outages", () => {
    assert.equal(isAuthSessionMissingError({ name: "AuthSessionMissingError", message: "Auth session missing!" }), true);
    assert.equal(isAuthSessionMissingError({ name: "AuthRetryableFetchError", message: "fetch failed" }), false);
    assert.equal(isAuthSessionMissingError(null), false);
  });
  test("classifies email-not-confirmed, rate limit and retryable fetch errors", () => {
    assert.equal(
      classifySignInError({ message: "Email not confirmed", code: "email_not_confirmed" }),
      "email_not_confirmed",
    );
    assert.equal(classifySignInError({ message: "Too many requests", status: 429 }), "rate_limited");
    assert.equal(
      classifySignInError({ name: "AuthRetryableFetchError", message: "fetch failed" }),
      "network",
    );
    assert.equal(classifySignInError(null), "unexpected");
  });

  test("every failure code has a non-empty user-facing message", () => {
    for (const [code, message] of Object.entries(ADMIN_LOGIN_ERROR_MESSAGES)) {
      assert.ok(message.length > 10, `${code} must have a useful message`);
    }
  });

  test("withTimeout resolves values and rejects hanging promises as timeout errors", async () => {
    assert.equal(await withTimeout(Promise.resolve("ok"), 50), "ok");
    await assert.rejects(
      withTimeout(new Promise(() => {}), 30),
      (error) => isTimeoutError(error),
    );
  });

  test("timeout errors from an identity check are recognized across realms", () => {
    const fake = new Error("late");
    fake.name = "RequestTimeoutError";
    assert.equal(isTimeoutError(fake), true);
  });
});

describe("[ADMIN LOGIN] Client, proxy and server wiring", () => {
  const clientSource = readFileSync(join(ROOT, "components/admin/admin-login-form.tsx"), "utf-8");
  const middlewareSource = readFileSync(join(ROOT, "lib/supabase/middleware.ts"), "utf-8");
  const serverAuthSource = readFileSync(join(ROOT, "lib/auth/admin.ts"), "utf-8");

  test("login form resets loading in a finally block and uses the shared login helper with a timeout", () => {
    assert.match(clientSource, /executeAdminLogin\(/);
    assert.match(clientSource, /AUTH_REQUEST_TIMEOUT_MS/);
    assert.match(clientSource, /finally\s*\{\s*setIsLoading\(false\);\s*\}/);
    assert.match(clientSource, /router\.replace\(targetPath\)/);
  });

  test("proxy and server authorization time-limit both auth and profile lookups", () => {
    for (const source of [middlewareSource, serverAuthSource]) {
      assert.ok(source.includes("withTimeout"), "must use withTimeout");
      assert.ok(source.includes("AUTH_REQUEST_TIMEOUT_MS"), "must use the shared timeout");
      assert.ok(source.includes('from("profiles")'), "must read role from profiles");
      assert.ok(source.includes('profile.role === "admin"') && source.includes('profile.role === "superadmin"'),
        "must accept admin and superadmin roles");
    }
  });

  test("neither proxy nor server auth grants access from an email address", () => {
    assert.ok(!/role\s*=\s*["']?admin["']?[^\n]*email/i.test(middlewareSource));
    assert.ok(!/email[^\n]*===?[^\n]*(admin|viruksham)/i.test(middlewareSource));
    assert.ok(!/email[^\n]*===?[^\n]*(admin|viruksham)/i.test(serverAuthSource));
  });
});
