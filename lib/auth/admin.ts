import { createClient } from "@/lib/supabase/server";
import { AUTH_REQUEST_TIMEOUT_MS, isTimeoutError, withTimeout } from "@/lib/auth/timeout";
import { isAuthSessionMissingError } from "@/lib/auth/login";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "superadmin";
  avatarUrl: string | null;
}

export type AdminAuthErrorCode =
  | "unauthenticated"
  | "unavailable"
  | "missing_profile"
  | "not_admin";

export interface GetAdminUserResult {
  user: { id: string; email?: string } | null;
  profile: AdminUser | null;
  isAdmin: boolean;
  errorCode?: AdminAuthErrorCode;
  error?: string;
}

/**
 * Server-side administrator profile verification.
 * Fetches the authenticated user from Supabase Auth and validates their
 * profile and role in the public.profiles database table.
 *
 * Every Supabase request has a time limit so protected pages fail closed
 * instead of hanging. Role is read from profiles.role only, never from email.
 */
export async function getAdminUser(): Promise<GetAdminUserResult> {
  try {
    const supabase = await createClient();

    let authResult;
    try {
      authResult = await withTimeout(
        supabase.auth.getUser(),
        AUTH_REQUEST_TIMEOUT_MS,
        "Session check timed out",
      );
    } catch (error) {
      return {
        user: null,
        profile: null,
        isAdmin: false,
        errorCode: "unavailable",
        error: error instanceof Error ? error.message : "Session check failed.",
      };
    }

    const {
      data: { user },
      error: authErr,
    } = authResult;

    if (authErr || !user) {
      const missingSession = !authErr || isAuthSessionMissingError(authErr);
      return {
        user: null,
        profile: null,
        isAdmin: false,
        errorCode: missingSession ? "unauthenticated" : "unavailable",
        error: authErr?.message ?? "No authenticated session.",
      };
    }

    let profileResult;
    try {
      profileResult = await withTimeout(
        supabase
          .from("profiles")
          .select("id, email, full_name, role, avatar_url")
          .eq("id", user.id)
          .maybeSingle(),
        AUTH_REQUEST_TIMEOUT_MS,
        "Profile lookup timed out",
      );
    } catch (error) {
      return {
        user: { id: user.id, email: user.email },
        profile: null,
        isAdmin: false,
        errorCode: isTimeoutError(error) ? "unavailable" : "missing_profile",
        error: error instanceof Error ? error.message : "Profile lookup failed.",
      };
    }

    const { data: profile, error: profileErr } = profileResult;

    if (profileErr) {
      const missing = profileErr.code === "PGRST116";
      return {
        user: { id: user.id, email: user.email },
        profile: null,
        isAdmin: false,
        errorCode: missing ? "missing_profile" : "unavailable",
        error: "Profile not found or inaccessible.",
      };
    }

    if (!profile) {
      return {
        user: { id: user.id, email: user.email },
        profile: null,
        isAdmin: false,
        errorCode: "missing_profile",
        error: "Profile not found.",
      };
    }

    const isAdmin =
      profile.role === "admin" || profile.role === "superadmin";

    if (!isAdmin) {
      return {
        user: { id: user.id, email: user.email },
        profile: null,
        isAdmin: false,
        errorCode: "not_admin",
        error: "User does not hold administrator role.",
      };
    }

    return {
      user: { id: user.id, email: user.email },
      profile: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role as "admin" | "superadmin",
        avatarUrl: profile.avatar_url,
      },
      isAdmin: true,
    };
  } catch (error) {
    return {
      user: null,
      profile: null,
      isAdmin: false,
      errorCode: "unavailable",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
