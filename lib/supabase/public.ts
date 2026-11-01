import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnvironment } from "./env";
// A separate anonymous client prevents cached public reads from inheriting administrator cookies.
export function createPublicClient() {
  const { url, publishableKey } = getSupabaseEnvironment();
  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
