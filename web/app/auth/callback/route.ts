import { teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authEmailRedirectOrigin } from "@/lib/auth/auth-email-redirect";
import { getSupabaseServerEnv } from "@/lib/env/supabase-server";
import { emailLinkErrorCode, emailLinkDestination, privateEmailRedirect } from "@/lib/auth/email-link";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const publicOrigin = authEmailRedirectOrigin(url.origin);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const nextPath = emailLinkDestination(url.searchParams.get("next"));
  const recovery = nextPath === "/teacher/reset-password" || nextPath === "/teacher/set-password";
  const parent = nextPath === "/parent" || nextPath.startsWith("/parent/");
  const loginError = new URL(parent ? "/parent/login" : "/login", publicOrigin);
  if (parent) {
    loginError.searchParams.set("next", nextPath);
  } else {
    loginError.searchParams.set("portal", "teacher");
    const intended = teacherSignupDestination(nextPath);
    if (intended !== "/teacher/beta") loginError.searchParams.set("next", intended);
  }
  const fail = (errorCode: string) => {
    loginError.searchParams.set("error", errorCode);
    return privateEmailRedirect(loginError);
  };
  if (url.searchParams.has("error")) return fail("email_link_invalid");
  const { url: supabaseUrl, anonKey } = getSupabaseServerEnv();
  if (!supabaseUrl || !anonKey) return fail("email_link_unavailable");

  // Existing PKCE links and the legacy admin implicit bridge remain valid.
  // A future token-hash template can call the same endpoint without storing
  // a PKCE verifier on the computer where signup/reset was requested.
  if (!code && !tokenHash && !type) {
    if (nextPath === "/teacher/set-password") {
      return privateEmailRedirect(new URL("/auth/email", publicOrigin));
    }
    return fail("email_link_invalid");
  }
  if ((code && (tokenHash || type)) ||
      (!code && (!tokenHash || tokenHash.length > 512 ||
        (recovery ? type !== "recovery" : type !== "email")))) {
    return fail("email_link_invalid");
  }
  const response = privateEmailRedirect(new URL(nextPath, publicOrigin));
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(supabaseUrl, anonKey, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options));
        },
      },
    });
    const result = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          token_hash: tokenHash!,
          type: recovery ? "recovery" : "email",
        });
    if (result.error || !result.data.session) {
      return fail(emailLinkErrorCode(result.error, recovery));
    }
    return response;
  } catch {
    // Never reflect an exception, code, token, or provider message into a URL.
    return fail("email_link_unavailable");
  }
}
