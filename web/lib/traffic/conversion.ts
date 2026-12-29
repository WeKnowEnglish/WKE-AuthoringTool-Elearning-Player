import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";

/** First-party teacher acquisition only. Never persist URLs with queries, inputs, or user ids. */
export const PUBLIC_EVENTS = ["landing_view", "resource_preview", "activity_preview", "activity_play", "download_unlock_viewed", "download_unlock_submitted", "download_unlock_validation_blocked", "download_unlock_request_failed", "download_started", "signup_clicked", "signup_form_opened", "signup_validation_blocked", "signup_submit_clicked", "signup_request_failed"] as const;
export const SERVER_EVENTS = ["download_unlock_succeeded", "download_unlock_failed", "download_delivered", "download_delivery_failed", "signup_submitted", "signup_response", "signup_failed_validation", "signup_failed_rate_limit", "signup_failed_unavailable", "signup_failed_provider", "account_created", "email_confirmed", "first_activity_saved", "first_class_created"] as const;
export type PublicEvent = typeof PUBLIC_EVENTS[number];
export type ConversionEvent = PublicEvent | typeof SERVER_EVENTS[number];

const digitalPracticePaths = new Set<string>([
  ...Object.values(COMMUNICATION_PACKS).map(pack => pack.practicePath),
  "/resources/daily-routines/morning-routines", "/resources/daily-routines/a-day-in-my-life", "/resources/school-things/borrow-and-return",
]);
export const isPublicDigitalPracticePath = (path: string) => digitalPracticePaths.has(path.replace(/\/$/, ""));

export function publicPageGroup(path: string): string | null {
  if (isPublicDigitalPracticePath(path)) return "/resources/*";
  if (path === "/") return "/";
  if (["/english-teaching-platform", "/teach-english-online", "/esl-activities-for-kids", "/resources", "/articles"].includes(path)) return path;
  if (path === "/articles/no-prep-english-games") return path;
  // Exact public course routes. Preserve the existing DB landing_group allowlist.
  if (path === "/teacher-training" || path === "/teacher-training/what-is-esl-teaching") return "other";
  if (/^\/articles\/[a-z0-9-]+\/?$/.test(path)) return "/articles/*";
  if (/^\/resources\/lesson-plans\/[a-z0-9-]+\/?$/.test(path)) return "/resources/*";
  if (/^\/resources\/[a-z0-9-]+\/?$/.test(path)) return "/resources/*";
  return null;
}
export function isPublicEvent(value: unknown): value is PublicEvent {
  return typeof value === "string" && (PUBLIC_EVENTS as readonly string[]).includes(value);
}
export function conversionEnvironment(origin: string, source: string | null): "production" | "qa" | "preview" {
  if (source?.toLowerCase() === "marketing_qa" || source?.toLowerCase() === "funnel_qa") return "qa";
  try {
    return ["weknowenglish.online", "www.weknowenglish.online"].includes(new URL(origin).hostname) ? "production" : "preview";
  } catch { return "preview"; }
}
/** Classify the actual requested site, not the configured auth redirect domain.
 * Public arrival reporting retains unrecognized hosts as unknown. */
export function requestTrafficEnvironment(
  h: Pick<Headers, "get">,
  source: string | null,
  requestUrl?: string,
): "production" | "qa" | "preview" | "unknown" {
  if (source && ["marketing_qa", "funnel_qa"].includes(source.toLowerCase())) return "qa";
  const origins = [h.get("origin"), h.get("x-forwarded-host"), h.get("host"), requestUrl];
  for (const value of origins) {
    if (!value) continue;
    try {
      const url = new URL(value.includes("://") ? value : `https://${value.split(",")[0].trim()}`);
      if (["weknowenglish.online", "www.weknowenglish.online"].includes(url.hostname)) return "production";
      if (["preview.weknowenglish.online", "localhost", "127.0.0.1"].includes(url.hostname)) return "preview";
    } catch { /* unknown host */ }
  }
  return "unknown";
}
/** Existing conversion/download schemas permit only three environments. Preserve
 * their non-production fallback until that schema is separately reviewed. */
export function conversionRequestEnvironment(h: Pick<Headers, "get">, source: string | null, requestUrl?: string) {
  const environment = requestTrafficEnvironment(h, source, requestUrl);
  return environment === "unknown" ? "preview" : environment;
}
export function sourceGroup(source: string | null, host: string | null): string {
  const v = (source || host || "").toLowerCase();
  if (!v) return "direct";
  if (/^(?:www\.|m\.|l\.)?facebook(?:\.com)?$|^fb$/.test(v)) return "facebook";
  if (/^(?:www\.)?google(?:\.[a-z.]+)?$/.test(v)) return "google";
  if (/instagram/.test(v)) return "instagram";
  if (/linkedin/.test(v)) return "linkedin";
  if (/bing/.test(v)) return "bing";
  return "other";
}
export function deviceGroup(ua: string): "mobile" | "desktop" | "unknown" {
  return !ua ? "unknown" : /Android|iPhone|iPad|Mobile/i.test(ua) ? "mobile" : "desktop";
}
