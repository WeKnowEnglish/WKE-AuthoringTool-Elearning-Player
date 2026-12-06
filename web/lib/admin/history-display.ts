const labels: Record<string, string> = {
  "account.created": "Account created", "account.first_login": "First sign-in",
  "account.email_confirmed": "Email confirmed", "student.class_joined": "Joined a class",
  teacher_beta_auto_approved: "Beta access activated",
  "teacher_access.approved": "Access request approved", "teacher_access.declined": "Access request declined",
  "teacher_access.invitation_resent": "Setup email accepted for sending",
  "teacher.invitation_resent": "Setup email accepted for sending", "teacher.invitation_failed": "Setup email failed",
  teacher_access_suspended: "Teacher access suspended", teacher_access_approved: "Teacher access restored",
  "teacher.access_profile_changed": "Teacher account type changed",
};

export function historyActionLabel(action: string): string {
  return labels[action] ?? action.replace(/[._]/g, " ");
}

/** Only human-facing, allowlisted details are displayed. Never dump raw metadata. */
export function historyDetails(metadata: Record<string, unknown>): string[] {
  const values: string[] = [];
  if (metadata.source === "account_backfill") values.push("Earlier account record");
  for (const key of ["class_title", "learning_band", "access_profile", "tier"] as const) {
    const value = metadata[key];
    if (typeof value === "string" && value) values.push(value.slice(0, 120));
  }
  if (metadata.welcome_email_sent === false) values.push("Setup email failed");
  return values;
}
