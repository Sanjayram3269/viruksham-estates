import { AUTH_REQUEST_TIMEOUT_MS, isTimeoutError, withTimeout } from "./timeout.ts";

export type AdminLoginFailureCode =
  | "invalid_credentials"
  | "email_not_confirmed"
  | "rate_limited"
  | "network"
  | "timeout"
  | "missing_profile"
  | "not_admin"
  | "profile_lookup_failed"
  | "unexpected";

export type AdminLoginResult =
  | {
      ok: true;
      user: { id: string; email: string | null };
      role: "admin" | "superadmin";
    }
  | {
      ok: false;
      code: AdminLoginFailureCode;
      message: string;
    };

export const ADMIN_LOGIN_ERROR_MESSAGES: Record<AdminLoginFailureCode, string> = {
  invalid_credentials: "Incorrect email or password. Please check your details and try again.",
  email_not_confirmed:
    "Your email address is not confirmed yet. Confirm it, then try again.",
  rate_limited: "Too many sign-in attempts. Wait a minute, then try again.",
  network: "Cannot reach the authentication service. Check your internet connection and try again.",
  timeout: "The sign-in request timed out. Check your internet connection and try again.",
  missing_profile:
    "No administrator profile is linked to this account. Ask a superadmin to create your profile.",
  not_admin: "Access Denied: Your account does not hold administrator privileges.",
  profile_lookup_failed:
    "Your administrator profile could not be verified. Please try again or contact a superadmin.",
  unexpected: "Sign-in failed. Please try again.",
};

type AuthErrorLike = {
  message?: string;
  name?: string;
  status?: number;
  code?: string;
};

function isNetworkFailure(error: unknown): boolean {
  const message = (
    error instanceof Error ? error.message : String((error as AuthErrorLike | null)?.message ?? "")
  ).toLowerCase();
  const name = error instanceof Error ? error.name : String((error as AuthErrorLike | null)?.name ?? "");
  return (
    name === "AuthRetryableFetchError" ||
    message.includes("failed to fetch") ||
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("econnrefused") ||
    message.includes("etimedout") ||
    message.includes("load failed")
  );
}

/** True when Supabase reports that there is simply no session cookie/user. */
export function isAuthSessionMissingError(
  error: { name?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  const name = error.name ?? "";
  const message = (error.message ?? "").toLowerCase();
  return name === "AuthSessionMissingError" || message.includes("auth session missing");
}

/** Classifies a signInWithPassword error. Never infers privileges from the email. */
export function classifySignInError(error: AuthErrorLike | null | undefined): AdminLoginFailureCode {
  if (!error) return "unexpected";
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toLowerCase();

  if (isNetworkFailure(error)) return "network";
  if (message.includes("timeout") || message.includes("timed out")) return "timeout";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "email_not_confirmed";
  }
  if (
    code === "over_request_rate_limit" ||
    code === "too_many_requests" ||
    error.status === 429 ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "rate_limited";
  }
  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials") ||
    message.includes("invalid credentials")
  ) {
    return "invalid_credentials";
  }
  return "unexpected";
}

function isMissingProfileError(error: { code?: string; status?: number; message?: string }): boolean {
  if (error.code === "PGRST116") return true;
  return typeof error.message === "string" && error.message.toLowerCase().includes("0 rows");
}

type SupabaseAuthLike = {
  auth: {
    signInWithPassword: (credentials: {
      email: string;
      password: string;
    }) => Promise<{
      data: { user: { id: string; email?: string | null } | null };
      error: AuthErrorLike | null;
    }>;
    signOut: () => Promise<{ error: AuthErrorLike | null }>;
  };
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        maybeSingle: () => PromiseLike<{
          data: { role?: string | null } | null;
          error: { code?: string; status?: number; message?: string } | null;
        }>;
      };
    };
  };
};

async function safeSignOut(supabase: SupabaseAuthLike, timeoutMs: number): Promise<void> {
  try {
    await withTimeout(supabase.auth.signOut(), Math.min(timeoutMs, 3_000), "Sign out timed out");
  } catch {
    // Best effort cleanup only; the caller already reports the real problem.
  }
}

function failure(code: AdminLoginFailureCode): AdminLoginResult {
  return { ok: false, code, message: ADMIN_LOGIN_ERROR_MESSAGES[code] };
}

/**
 * Runs the full administrator sign-in flow with bounded waits:
 * 1. signInWithPassword
 * 2. profiles lookup by the authenticated user's UUID (profiles.id)
 * 3. role check: only "admin" or "superadmin" profiles are accepted
 *
 * The session is signed out again when the account has no admin profile
 * or does not hold an administrator role.
 */
export async function executeAdminLogin(
  supabase: SupabaseAuthLike,
  credentials: { email: string; password: string },
  options: { timeoutMs?: number } = {},
): Promise<AdminLoginResult> {
  const timeoutMs = options.timeoutMs ?? AUTH_REQUEST_TIMEOUT_MS;

  let signIn;
  try {
    signIn = await withTimeout(
      supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      }),
      timeoutMs,
      "Sign-in request timed out",
    );
  } catch (error) {
    if (isTimeoutError(error)) return failure("timeout");
    if (isNetworkFailure(error)) return failure("network");
    return failure("unexpected");
  }

  if (signIn.error) {
    return failure(classifySignInError(signIn.error));
  }

  const user = signIn.data.user;
  if (!user || !user.id) {
    return {
      ok: false,
      code: "unexpected",
      message: "Authentication failed. No user session was established. Please try again.",
    };
  }

  let profileResult;
  try {
    profileResult = await withTimeout(
      supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle(),
      timeoutMs,
      "Profile request timed out",
    );
  } catch (error) {
    await safeSignOut(supabase, timeoutMs);
    if (isTimeoutError(error)) return failure("timeout");
    if (isNetworkFailure(error)) return failure("network");
    return failure("profile_lookup_failed");
  }

  if (profileResult.error) {
    await safeSignOut(supabase, timeoutMs);
    if (isMissingProfileError(profileResult.error)) return failure("missing_profile");
    if (isNetworkFailure(profileResult.error)) return failure("network");
    return failure("profile_lookup_failed");
  }

  if (!profileResult.data) {
    await safeSignOut(supabase, timeoutMs);
    return failure("missing_profile");
  }

  const role = profileResult.data.role;
  if (role !== "admin" && role !== "superadmin") {
    await safeSignOut(supabase, timeoutMs);
    return failure("not_admin");
  }

  return {
    ok: true,
    user: { id: user.id, email: user.email ?? null },
    role,
  };
}
