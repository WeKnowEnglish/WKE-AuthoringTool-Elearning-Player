"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import {
  isStudentSelfRegistrationEnabled,
  STUDENT_SELF_REGISTRATION_DISABLED_MESSAGE,
} from "@/lib/auth/student-registration-policy";
import {
  normalizeUsername,
  usernameToStudentEmail,
  validateStudentPin,
  validateUsername,
} from "@/lib/auth/student-credentials";
import { isLearningBand, type LearningBand } from "@/lib/learning-band";

export type StudentAuthResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

function opaqueRateLimitKey(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}

async function studentRegistrationClientKey(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address =
    requestHeaders.get("cf-connecting-ip")?.trim() ||
    forwardedFor ||
    requestHeaders.get("x-real-ip")?.trim() ||
    `unknown:${requestHeaders.get("user-agent")?.slice(0, 120) || "client"}`;
  return opaqueRateLimitKey(address);
}

export async function registerStudentAccount(input: {
  username: string;
  pin: string;
  learningBand: string;
}): Promise<StudentAuthResult> {
  if (!isStudentSelfRegistrationEnabled()) {
    return { ok: false, error: STUDENT_SELF_REGISTRATION_DISABLED_MESSAGE };
  }

  const normalized = normalizeUsername(input.username);
  const usernameErr = validateUsername(normalized);
  if (usernameErr) return { ok: false, error: usernameErr };

  const pinErr = validateStudentPin(input.pin);
  if (pinErr) return { ok: false, error: pinErr };
  if (input.pin.trim().length !== 6) {
    return { ok: false, error: "Choose a secret code with 6 numbers." };
  }

  if (!isLearningBand(input.learningBand)) {
    return { ok: false, error: "Pick a level first (A1, A2, or B1)." };
  }
  const learningBand: LearningBand = input.learningBand;

  const admin = createServiceRoleSupabase();
  if (!admin) {
    return {
      ok: false,
      error: "New student account creation is temporarily unavailable. Ask your teacher or parent for help.",
    };
  }

  const clientKey = await studentRegistrationClientKey();
  // One atomic database command shares the 10/hour network and 3/day username
  // quotas across hosts. An unavailable limiter never falls back to memory.
  const { data: allowed, error: limitError } = await admin.rpc("consume_student_registration_limits", {
    p_client_key: clientKey,
    p_username_key: opaqueRateLimitKey(normalized),
  });
  if (limitError || typeof allowed !== "boolean") {
    return { ok: false, error: "New student account creation is temporarily unavailable. Please try again shortly." };
  }
  if (!allowed) {
    return {
      ok: false,
      error: "Too many account creation attempts. Ask a teacher or parent for help.",
    };
  }

  const { data: existing } = await admin
    .from("student_profiles")
    .select("user_id")
    .eq("username_normalized", normalized)
    .maybeSingle();

  if (existing?.user_id) {
    return { ok: false, error: "That username is taken. Try another one!" };
  }

  const email = usernameToStudentEmail(normalized);
  const displayName = normalized;

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: input.pin.trim(),
    email_confirm: true,
    app_metadata: { role: "student" },
    user_metadata: {
      display_name: displayName,
      username: normalized,
      learning_band: learningBand,
    },
  });

  if (createError) {
    if (/already|registered|exists/i.test(createError.message)) {
      return { ok: false, error: "That username is taken. Try another one!" };
    }
    return { ok: false, error: createError.message };
  }

  const userId = created.user?.id;
  if (!userId) {
    return { ok: false, error: "Could not create your account. Please try again." };
  }

  const { error: profileError } = await admin.from("student_profiles").insert({
    user_id: userId,
    username: normalized,
    username_normalized: normalized,
    display_name: displayName,
    learning_band: learningBand,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    return { ok: false, error: profileError.message };
  }

  return { ok: true, email };
}

export async function updateStudentLearningBand(learningBand: string): Promise<{ ok: boolean; error?: string }> {
  if (!isLearningBand(learningBand)) {
    return { ok: false, error: "Invalid level." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in." };
  if (user.app_metadata?.role !== "student") {
    return { ok: false, error: "Only students can update learning level." };
  }

  const { error: metaError } = await supabase.auth.updateUser({
    data: { learning_band: learningBand },
  });
  if (metaError) return { ok: false, error: metaError.message };

  const { error: profileError } = await supabase
    .from("student_profiles")
    .update({ learning_band: learningBand, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);

  if (profileError) return { ok: false, error: profileError.message };

  return { ok: true };
}
