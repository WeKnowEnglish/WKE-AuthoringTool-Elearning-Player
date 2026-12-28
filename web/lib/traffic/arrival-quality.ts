import { requestTrafficEnvironment, sourceGroup } from "./conversion";
import type { TrafficAttribution } from "./attribution";

export type ArrivalEnvironment = "production" | "preview" | "qa" | "unknown";
export type ArrivalTrafficKind = "browser_observed" | "known_automation" | "unknown";

/** Scope arrivals to published public pages. Never persist private route IDs, invite
 * tokens, arbitrary paths or unknown resource slugs in the acquisition report. */
export function publicArrivalPath(path: string, publishedPaths: ReadonlySet<string>): string | null {
  const normalized = path === "/" ? path : path.replace(/\/$/, "");
  return publishedPaths.has(normalized) ? normalized : null;
}

/** A missing or unrecognized host stays unknown, rather than guessing production. */
export function arrivalEnvironment(headers: Pick<Headers, "get">, source: string | null, requestUrl?: string): ArrivalEnvironment {
  return requestTrafficEnvironment(headers, source, requestUrl);
}
/** Positive signals for automation, not a claim that remaining clients are humans. */
export function arrivalTrafficKind(userAgent: string | null): ArrivalTrafficKind {
  if (!userAgent?.trim()) return "unknown";
  if (/headlesschrome|playwright|selenium|puppeteer|crawler|spider|\bbot\b|[a-z]bot\b|\bcurl\b|\bwget\b|python-requests|facebookexternalhit|meta-externalagent/i.test(userAgent)) return "known_automation";
  return /Mozilla\//i.test(userAgent) ? "browser_observed" : "unknown";
}
export function safeCampaignLabel(value: string | null): string | null {
  return value && /^[a-z0-9_-]{1,64}$/i.test(value) ? value.toLowerCase() : null;
}

function arrivalSourceGroup(source: string | null): string {
  const v = (source ?? "").toLowerCase();
  if (/^(?:chatgpt(?:\.com)?|chat\.openai\.com)$/.test(v)) return "chatgpt";
  if (/^(?:(?:www\.|m\.)?reddit\.com|reddit)$/.test(v)) return "reddit";
  if (/^(?:youtube|(?:www\.|m\.)?youtube\.com|youtu\.be)$/.test(v)) return "youtube";
  if (/^(?:tiktok|(?:www\.|m\.)?tiktok\.com)$/.test(v)) return "tiktok";
  if (/^(?:email|newsletter)$/.test(v)) return "email";
  return sourceGroup(v || null, null);
}

export function buildArrivalStorageFields(attr: TrafficAttribution, headers: Pick<Headers, "get">, publishedPaths: ReadonlySet<string>, requestUrl?: string) {
  const landingPath = publicArrivalPath(attr.landingPath, publishedPaths);
  if (!landingPath) return null;
  const utmSource = safeCampaignLabel(attr.utmSource);
  const knownSource = arrivalSourceGroup(utmSource);
  const knownReferrer = arrivalSourceGroup(attr.referrerHost);
  // Prefer explicitly tagged known channels; use a known referrer if the campaign
  // label is unfamiliar. A labelled unknown source is still "other", not "direct".
  const source = knownSource !== "direct" && knownSource !== "other" ? knownSource :
    knownReferrer !== "direct" && knownReferrer !== "other" ? knownReferrer :
    (attr.utmSource || attr.referrerHost) ? "other" : "direct";
  return {
    visitor_id: attr.visitorId,
    landing_path: landingPath,
    source_group: source,
    utm_source: utmSource,
    utm_medium: safeCampaignLabel(attr.utmMedium),
    utm_campaign: safeCampaignLabel(attr.utmCampaign),
    captured_at: attr.capturedAt,
    environment: arrivalEnvironment(headers, attr.utmSource, requestUrl),
    traffic_kind: arrivalTrafficKind(headers.get("user-agent")),
  };
}
