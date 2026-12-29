"use server";

import { headers } from "next/headers";
import { teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";
import { conversionContext, recordConversion } from "@/lib/traffic/record-conversion";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimitAllow } from "@/lib/rate-limit/memory";
import { authCallbackRedirectUrl, authEmailRedirectOrigin } from "@/lib/auth/auth-email-redirect";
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
  nextPath?: string,
): Promise<{ ok: true; signedIn: boolean } | { ok: false; error: string }> {
  const conversion = await conversionContext();
  await recordConversion("signup_submitted", conversion);
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    await recordConversion("signup_failed_validation", conversion);
    return { ok: false, error: parsed.error.issues[0]?.message || "Enter your name, email, and password." };
  }
  const value = parsed.data;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimitAllow(`teacher-beta:${ip}`, 6, 60 * 60 * 1000)) {
    await recordConversion("signup_failed_rate_limit", conversion);
    return { ok: false, error: "Too many signup attempts. Please try again later." };
  }
  try {
    const supabase = await createClient();
    // Fail closed if the account policy migration has not been deployed.
    const readiness = await supabase.rpc("teacher_beta_signup_ready");
    if (readiness.error || readiness.data !== true) {
      await recordConversion("signup_failed_unavailable", conversion);
      return { ok: false, error: "Teacher beta signup is temporarily unavailable. Please try again later." };
    }
    const signupAttribution = await readTrafficAttribution();
    const emailOrigin = authEmailRedirectOrigin(h.get("origin"));
    const { data, error } = await supabase.auth.signUp({
      email: value.email,
      password: value.password,
      options: {
        emailRedirectTo: authCallbackRedirectUrl(teacherSignupDestination(nextPath), h.get("origin")),
        data: {
          full_name: value.fullName,
          school: value.school || "",
          teacher_beta_signup: true,
          // Navigation hint only, never authorization. A generic email-code page
          // opened on another device can recover the original allowlisted pack.
          teacher_signup_destination: teacherSignupDestination(nextPath),
          // A future shared email template may select between fixed literal
          // preview/production links. Never interpolate a user-supplied URL.
          ...(emailOrigin === "https://preview.weknowenglish.online" ? { teacher_signup_site: "preview" } :
            emailOrigin === "https://weknowenglish.online" ? { teacher_signup_site: "production" } : {}),
          // First-touch campaign data follows this teacher into Auth. It is
          // analytics context only; permissions continue to use app metadata.
          ...(signupAttribution ? { signup_attribution: signupAttribution } : {}),
          ...(conversion ? { signup_conversion_environment: conversion.environment } : {}),
        },
      },
    });
    if (error) {
      await recordConversion("signup_failed_provider", conversion);
      return { ok: false, error: "We could not complete signup. Try again, or sign in if you already have an account." };
    }
    await recordConversion("signup_response", conversion);
    // Supabase intentionally conceals existing emails. Never infer approval from a user response.
    return { ok: true, signedIn: Boolean(data.session) };
  } catch {
    await recordConversion("signup_failed_unavailable", conversion);
    return { ok: false, error: "Signup is temporarily unavailable. Please try again later." };
  }
}
