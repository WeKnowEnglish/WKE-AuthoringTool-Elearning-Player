"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { rateLimitAllow } from "@/lib/rate-limit/memory";
import { authCallbackRedirectUrl } from "@/lib/auth/auth-email-redirect";
import { validateTeacherAccessRequest, type TeacherAccessRequestInput } from "@/lib/teacher-access/request-validation";

export async function signUpTeacherBeta(
  input: TeacherAccessRequestInput & { password: string },
): Promise<{ ok: true; signedIn: boolean } | { ok: false; error: string }> {
  if (!input || ["fullName", "email", "school", "reason"].some(
    (key) => typeof input[key as keyof TeacherAccessRequestInput] !== "string",
  ) || (input.website != null && typeof input.website !== "string")) {
    return { ok: false, error: "Enter your name, email, school, and teaching plans." };
  }
  const validated = validateTeacherAccessRequest(input);
  if (!validated.ok) return validated;
  if (typeof input.password !== "string" || input.password.length < 10 || input.password.length > 128) {
    return { ok: false, error: "Choose a password between 10 and 128 characters." };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimitAllow(`teacher-beta:${ip}`, 6, 60 * 60 * 1000)) {
    return { ok: false, error: "Too many signup attempts. Please try again later." };
  }
  try {
    const supabase = await createClient();
    // Fail closed if the account policy migration has not been deployed.
    const readiness = await supabase.rpc("teacher_beta_signup_ready");
    if (readiness.error || readiness.data !== true) {
      return { ok: false, error: "Teacher beta signup is temporarily unavailable. Please try again later." };
    }
    const { data, error } = await supabase.auth.signUp({
      email: validated.value.email,
      password: input.password,
      options: {
        emailRedirectTo: authCallbackRedirectUrl("/teacher/beta", h.get("origin")),
        data: {
          full_name: validated.value.fullName,
          school: validated.value.school,
          teacher_beta_signup: true,
          teacher_beta_reason: validated.value.reason,
        },
      },
    });
    if (error) return { ok: false, error: "We could not complete signup. Try again, or sign in if you already have an account." };
    // Supabase intentionally conceals existing emails. Never infer approval from a user response.
    return { ok: true, signedIn: Boolean(data.session) };
  } catch {
    return { ok: false, error: "Signup is temporarily unavailable. Please try again later." };
  }
}
