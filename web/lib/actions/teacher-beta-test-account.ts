"use server";

import { revalidatePath } from "next/cache";
import { findAuthUserByEmail, requireAdminContext } from "@/lib/admin/admin-context";

type Input = { fullName: string; email: string; password: string };
type Result =
  | { ok: true; userId: string; email: string; auditWarning?: string }
  | { ok: false; error: string };

/** Administrator-created, separate login for testing the real beta permissions. */
export async function createTeacherBetaTestAccount(input: Input): Promise<Result> {
  const gate = await requireAdminContext();
  if (!gate.ok) return gate;
  if (!input || typeof input.fullName !== "string" || typeof input.email !== "string" ||
      typeof input.password !== "string") {
    return { ok: false, error: "Enter a name, email, and password for the test account." };
  }
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  if (fullName.length < 2 || fullName.length > 120) {
    return { ok: false, error: "Enter a test account name between 2 and 120 characters." };
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (input.password.trim().length < 10 || input.password.length > 128) {
    return { ok: false, error: "Choose a password between 10 and 128 characters." };
  }
  const readiness = await gate.ctx.service.rpc("teacher_beta_signup_ready");
  if (readiness.error || readiness.data !== true) {
    return { ok: false, error: "Apply the teacher beta account policy before creating a test account." };
  }
  const existing = await findAuthUserByEmail(gate.ctx.service, email);
  if (existing) {
    return { ok: false, error: "That email already has an account. Choose an unused email for the beta test account." };
  }
  const created = await gate.ctx.service.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: {
      role: "teacher",
      admin: false,
      teacher_tier: "light",
      teacher_access_status: "approved",
      must_change_password: false,
      teacher_experience: "beta",
      teacher_beta_test_account: true,
    },
  });
  if (created.error || !created.data.user?.id) {
    return { ok: false, error: created.error?.message ?? "Could not create the beta test account." };
  }
  const userId = created.data.user.id;
  const profile = await gate.ctx.service.from("teacher_profiles").upsert(
    { user_id: userId, display_name: fullName.slice(0, 80) },
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (profile.error && !/teacher_profiles|relation|schema cache/i.test(profile.error.message)) {
    await gate.ctx.service.auth.admin.deleteUser(userId, true).catch(() => undefined);
    return { ok: false, error: `The account could not be completed: ${profile.error.message}` };
  }

  // Auth creation and audit storage are separate services. A failed audit must
  // never tell the administrator that an already-created login does not exist.
  let auditWarning: string | undefined;
  try {
    const audit = await gate.ctx.service.from("admin_audit_log").insert({
      actor_user_id: gate.ctx.userId,
      action: "teacher_beta_test_account_created",
      target_type: "teacher",
      target_id: userId,
      target_email: email,
      metadata: { tier: "light", experience: "beta", testAccount: true },
    });
    if (audit.error) auditWarning = "The account is ready, but its audit entry could not be saved.";
  } catch {
    auditWarning = "The account is ready, but its audit entry could not be saved.";
  }
  revalidatePath("/teacher/admin/teachers");
  revalidatePath("/teacher/admin");
  // Never return or store the password in feedback, audit metadata, or URLs.
  return { ok: true, userId, email, ...(auditWarning ? { auditWarning } : {}) };
}
