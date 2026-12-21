import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { parseSupabaseEnvironment } from "./env";
import { getSafeRedirectPath } from "../auth/redirect";
import { AUTH_REQUEST_TIMEOUT_MS, withTimeout } from "../auth/timeout";
import { isAuthSessionMissingError } from "../auth/login";

export { getSafeRedirectPath };

/** Keeps refreshed session cookies on redirect responses. */
function redirectWithCookies(url: URL, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

/**
 * Next.js 16 Session Refresh & Admin Route Protection Proxy
 * Updates session cookies on incoming requests and enforces server-side profile role authorization for /admin routes.
 * Supabase calls are time-limited and fail closed with explicit error codes instead of hanging.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Safe lazy environment check
  let env;
  try {
    env = parseSupabaseEnvironment({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NODE_ENV: process.env.NODE_ENV,
    });
  } catch {
    // If environment is missing/malformed, redirect /admin access to login with missing_config indicator.
    // Public routes remain unaffected.
    if (
      request.nextUrl.pathname.startsWith("/admin") &&
      request.nextUrl.pathname !== "/admin/login"
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("error", "missing_config");
      return NextResponse.redirect(url);
    }
    return response;
  }

  const pathname = request.nextUrl.pathname;

  // Public routes do not need Supabase session work.
  if (!pathname.startsWith("/admin")) {
    return response;
  }

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const isLoginPage = pathname === "/admin/login";

  const toLogin = (errorCode: "unauthorized" | "unavailable", includeNext: boolean) => {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    if (includeNext) {
      const relativeNext = pathname + request.nextUrl.search;
      if (relativeNext.startsWith("/admin") && relativeNext !== "/admin/login") {
        url.searchParams.set("next", relativeNext);
      }
    }
    url.searchParams.set("error", errorCode);
    return redirectWithCookies(url, response);
  };

  // 1. Authenticate user session with Supabase Auth (time-limited, fails closed)
  let user = null;
  let authFailed = false;
  try {
    const { data, error } = await withTimeout(
      supabase.auth.getUser(),
      AUTH_REQUEST_TIMEOUT_MS,
      "Session check timed out",
    );
    user = data.user;
    authFailed = Boolean(error) && !user && !isAuthSessionMissingError(error);
  } catch {
    authFailed = true;
  }

  if (authFailed) {
    // Authentication service unreachable or too slow.
    if (isLoginPage) return response;
    return toLogin("unavailable", false);
  }

  // Unauthenticated user flow
  if (!user) {
    if (!isLoginPage) return toLogin("unauthorized", true);
    return response;
  }

  // 2. Server-side profile authorization check (query profiles table for role by auth UUID)
  let profile = null;
  let profileFailed = false;
  try {
    const { data, error } = await withTimeout(
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      AUTH_REQUEST_TIMEOUT_MS,
      "Profile lookup timed out",
    );
    if (error) {
      profileFailed = true;
    } else {
      profile = data;
    }
  } catch {
    profileFailed = true;
  }

  if (profileFailed) {
    if (isLoginPage) return response;
    return toLogin("unavailable", false);
  }

  const isAdmin =
    profile && (profile.role === "admin" || profile.role === "superadmin");

  if (!isAdmin) {
    // Authenticated user lacks administrator profile or role
    if (!isLoginPage) return toLogin("unauthorized", false);
    return response;
  }

  // Authenticated administrator accessing login page -> redirect to dashboard/next
  if (isLoginPage) {
    const rawNext = request.nextUrl.searchParams.get("next");
    const safePath = getSafeRedirectPath(rawNext);
    const url = request.nextUrl.clone();
    url.pathname = safePath;
    url.search = "";
    return redirectWithCookies(url, response);
  }

  return response;
}
