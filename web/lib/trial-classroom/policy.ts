import { z } from "zod";

export const trialEmail = z.email().trim().max(254);
export const trialId = z.string().regex(/^vcs_trial_[a-f0-9]{32}$/);
export const trialSecret = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const trialRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("prepare") }).strict(),
  z.object({ action: z.literal("admit"), invitation: trialSecret, email: trialEmail }).strict(),
  z.object({ action: z.literal("cta") }).strict(),
]);

/** No email fallback: entitlement is a single explicit server-managed account ID. */
export function trialHostEntitled(user: { id: string; app_metadata?: Record<string, unknown>; banned_until?: string } | null,
  settings: { enabled?: string; hostId?: string }, activeAdmin: boolean): boolean {
  return settings.enabled === "true" && !!settings.hostId && user?.id === settings.hostId && activeAdmin &&
    (!user.banned_until || Date.parse(user.banned_until) <= Date.now());
}

export function sameOriginTrialRequest(request: Request): boolean {
  const expected = new URL(process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_ORIGIN || request.url).origin;
  return request.headers.get("origin") === expected && request.headers.get("sec-fetch-site") !== "cross-site";
}
