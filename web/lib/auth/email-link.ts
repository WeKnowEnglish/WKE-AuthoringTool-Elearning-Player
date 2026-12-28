import { NextResponse } from "next/server";
import { teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";

/** Only the established email journeys may be chosen by a callback URL. */
export function emailLinkDestination(value: string | null): string {
  if (!value || !value.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(value) || value.startsWith("//")) return "/teacher/beta";
  const base = new URL("https://auth-path.invalid");
  let path: URL;
  try { path = new URL(value, base); } catch { return "/teacher/beta"; }
  if (path.origin !== base.origin || path.hash || path.pathname !== value.split("?")[0] ||
      /%2f|%5c|%2e/i.test(path.pathname)) return "/teacher/beta";
  if (value === "/teacher/reset-password" || value === "/teacher/set-password") return value;
  if (path.pathname === "/parent" || path.pathname.startsWith("/parent/")) {
    // Preserve established invitation destinations and their search parameters.
    return path.pathname + path.search;
  }
  return teacherSignupDestination(value);
}

export function privateEmailRedirect(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export function emailLinkErrorCode(error: { code?: string; message?: string } | null, recovery: boolean): string {
  if (error?.code === "flow_state_not_found" || /pkce.*verifier|code verifier|flow state/i.test(error?.message ?? "")) {
    return recovery ? "email_link_recovery_browser" : "email_link_signin_browser";
  }
  return "email_link_invalid";
}
