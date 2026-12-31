/** A reserved namespace is denied by every legacy app, before migration exists. */
export function isPrivateTrialSessionId(value: unknown): boolean {
  return typeof value === "string" && value.toLowerCase().startsWith("vcs_trial_");
}
export function isPrivateTrialDailyRoom(value: unknown): boolean {
  return typeof value === "string" && value.toLowerCase().startsWith("wke-trial-");
}
export function isPrivateTrialSessionRow(row: Record<string, unknown>): boolean {
  return row.trial_native===true || isPrivateTrialSessionId(row.id);
}
