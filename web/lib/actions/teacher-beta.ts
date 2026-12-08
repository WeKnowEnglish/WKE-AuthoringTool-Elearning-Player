"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimitAllow } from "@/lib/rate-limit/memory";
import { authCallbackRedirectUrl } from "@/lib/auth/auth-email-redirect";
import { readTrafficAttribution } from "@/lib/traffic/read-attribution";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(10, "Choose a password between 10 and 128 characters.").max(128),
  school: z.string().trim().max(180).optional(),
  website: z.string().trim().max(0, "Signup could not be submitted.").optional(),
});
type SignupInput = z.input<typeof signupSchema>;

export async function signUpTeacherBeta(
  input: SignupInput,
): Promise<{ ok: true; signedIn: boolean } | { ok: false; error: string }> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Enter your name, email, and password." };
  const value = parsed.data;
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
    const signupAttribution = await readTrafficAttribution();
    const { data, error } = await supabase.auth.signUp({
      email: value.email,
      password: value.password,
      options: {
        emailRedirectTo: authCallbackRedirectUrl("/teacher/beta", h.get("origin")),
        data: {
          full_name: value.fullName,
          school: value.school || "",
          teacher_beta_signup: true,
          // First-touch campaign data follows this teacher into Auth. It is
          // analytics context only; permissions continue to use app metadata.
          ...(signupAttribution ? { signup_attribution: signupAttribution } : {}),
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
