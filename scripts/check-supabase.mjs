import { lookup } from "node:dns/promises";
import { getSupabaseEnvironment } from "../lib/supabase/env.ts";

// Read-only connectivity check. No tables, users, sessions or business records
// are created. Do not print environment values or remote response bodies.
try {
  const { url, publishableKey } = getSupabaseEnvironment();

  // Detect local DNS rewriting early so the error is clear and fast.
  let resolvedAddress = null;
  try {
    resolvedAddress = (await lookup(new URL(url).hostname)).address;
  } catch {
    // Let the fetch below report the failure.
  }
  if (
    resolvedAddress === "127.0.0.1" ||
    resolvedAddress === "::1" ||
    resolvedAddress === "0.0.0.0"
  ) {
    throw new Error(
      `Local DNS resolved the Supabase host to loopback (${resolvedAddress}). ` +
        "UDP DNS is being rewritten on this machine, so this is not an app or Supabase fault. " +
        'For local checks run: NODE_OPTIONS="--import ./scripts/local-doh-resolver.mjs" npm run check:supabase',
    );
  }

  const response = await fetch(`${url}/auth/v1/settings`, {
    headers: { apikey: publishableKey },
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(`Supabase connection check failed (HTTP ${response.status}).`);
  }

  const settings = await response.json();
  if (!settings || typeof settings.external !== "object" || settings.external === null) {
    throw new Error("Supabase did not return the expected Auth settings response.");
  }

  console.log("Supabase Auth endpoint reachable; publishable key accepted.");
  console.log("This does not verify database permissions, RLS, or admin authentication.");
} catch (error) {
  console.error(
    error instanceof TypeError
      ? "Supabase connection failed. Check the project URL and network access."
      : error instanceof Error
        ? error.message
        : "Supabase connection check failed.",
  );
  process.exitCode = 1;
}
