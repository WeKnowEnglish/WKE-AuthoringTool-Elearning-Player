import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authEmailRedirectOrigin } from "@/lib/auth/auth-email-redirect";
import { isTeacherBeta, mustChangePassword } from "@/lib/auth/roles";
import { teacherEmailVerificationHref, teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";
import { getSupabaseServerEnv } from "@/lib/env/supabase-server";
import { rateLimitAllow } from "@/lib/rate-limit/memory";

export const dynamic = "force-dynamic";

const inputSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).email(),
  // Accept the site's configured eight-digit OTPs and older six-digit codes.
  // Supabase still validates the actual code and its expiry.
  code: z.string().trim().regex(/^(?:[0-9]{6}|[0-9]{8})$/),
});
type PendingCookie = { name: string; value: string; options: CookieOptions };

function privateRedirect(url: URL, pendingCookies: PendingCookie[] = []) {
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  for (const { name, value, options } of pendingCookies) response.cookies.set(name, value, options);
  return response;
}

function sameOriginSubmission(request: NextRequest, origin: string) {
  const site = request.headers.get("sec-fetch-site");
  const submittedOrigin = request.headers.get("origin");
  if (site && site !== "same-origin") return false;
  if (submittedOrigin === origin) return true;
  // A native form POST from our no-referrer page can have an opaque Origin.
  // Only accept it with browser-provided same-origin fetch metadata.
  return (submittedOrigin === "null" || !submittedOrigin) && site === "same-origin";
}

// Intentionally POST-only: email scanners and GET navigation do not verify codes.
export async function POST(request: NextRequest) {
  // Resolve the configured deployment origin, not Next's internal listener:
  // Next may report localhost even when the browser uses another public host.
  // Local development uses an explicit loopback APP_ORIGIN for this flow.
  const publicOrigin = authEmailRedirectOrigin();
  let next: string | undefined;
  const fail = (error: "invalid" | "unavailable" | "session" = "invalid") => {
    const url = new URL(teacherEmailVerificationHref(next), publicOrigin);
    url.searchParams.set("error", error);
    return privateRedirect(url);
  };

  if (!sameOriginSubmission(request, publicOrigin)) return fail();
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded") ||
      Number(request.headers.get("content-length")) > 4096) return fail();

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") || "unknown";
  if (!rateLimitAllow(`teacher-email-code:${ip}`, 30, 15 * 60 * 1000)) return fail();

  try {
    const form = await request.formData();
    const requestedNext = form.get("next");
    next = typeof requestedNext === "string" ? teacherSignupDestination(requestedNext) : undefined;
    const parsed = inputSchema.safeParse({ email: form.get("email"), code: form.get("code") });
    if (!parsed.success || form.getAll("email").length !== 1 || form.getAll("code").length !== 1) return fail();

    // A signup browser can have a PKCE *verifier* cookie but no session.
    // Match only the actual session storage key and its numbered chunks.
    if (request.cookies.getAll().some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name))) {
      return fail("session");
    }

    const { url, anonKey } = getSupabaseServerEnv();
    if (!url || !anonKey) return fail("unavailable");
    const pendingCookies: PendingCookie[] = [];
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => { pendingCookies.push(...cookies); },
      },
    });

    const result = await supabase.auth.verifyOtp({
      email: parsed.data.email, token: parsed.data.code, type: "email",
    });
    const user = result.data.user;
    // The provider owns verification and session issuance; this route never
    // writes access status or grants a role. Only established, approved beta
    // teachers may receive its session cookies (not invite/recovery accounts).
    if (result.error || !result.data.session || !user?.email_confirmed_at ||
        user.app_metadata?.role !== "teacher" || user.app_metadata?.teacher_access_status !== "approved" ||
        !isTeacherBeta(user) || mustChangePassword(user)) return fail();

    // First-touch conversion is recorded by the existing auth.users trigger,
    // from the original signup metadata, not this browser's tracking cookie.
    const storedNext = user.user_metadata?.teacher_signup_destination;
    const destination = teacherSignupDestination(typeof storedNext === "string" ? storedNext : next);
    return privateRedirect(new URL(destination, publicOrigin), pendingCookies);
  } catch {
    // Never put an email, code, credential or provider error into a URL or log.
    return fail("unavailable");
  }
}
