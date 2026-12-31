import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { rateLimitAllow } from "@/lib/rate-limit";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { conversionRequestEnvironment, sourceGroup } from "@/lib/traffic/conversion";
import { readTrafficAttribution } from "@/lib/traffic/read-attribution";
import { calculateParentQuote, STANDARD_PACK_LESSONS } from "@/lib/marketing/parent-quote";
import { ADULT_CONTACT_CONSENT_VERSION, CONTACT_PLACEMENTS, CONTACT_PURPOSES } from "./contact-purpose";

const adultContactSchema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  purpose: z.enum(CONTACT_PURPOSES),
  placement: z.enum(CONTACT_PLACEMENTS),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
  quote: z.object({ format: z.enum(["individual", "small-group"]), minutes: z.union([z.literal(50), z.literal(80)]) }).strict().optional(),
}).strict().refine(value => value.purpose === "parent_classes" ? value.placement === "families" : value.purpose === "teacher_beta" ? value.placement !== "families" : value.placement === "homepage").refine(value => !value.quote || (value.purpose === "parent_classes" && value.placement === "families"));

export function isSameOriginLead(request: Request): boolean {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  try {
    if (!origin || (fetchSite && fetchSite !== "same-origin")) return false;
    if (origin === new URL(request.url).origin) return true;
    // Next may see the internal listener behind the hosting reverse proxy.
    // Require an exact, well-formed forwarded origin, never a broad suffix.
    const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    return !!host && !!proto && /^(https?)$/.test(proto) && /^[a-zA-Z0-9.:-]+$/.test(host) && origin === new URL(`${proto}://${host}`).origin;
  } catch { return false; }
}

export type ContactResult = { ok: true } | { ok: false; status: 400 | 403 | 429 | 503; error: string };

export async function captureAdultContactLead(request: Request, input: unknown): Promise<ContactResult> {
  if (!isSameOriginLead(request)) return { ok: false, status: 403, error: "Please submit the form from this website." };
  const parsed = adultContactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, status: 400, error: "Enter an adult email address and confirm the contact permission." };
  try {
    const db = createServiceRoleSupabase();
    if (!db) return { ok: false, status: 503, error: "Contact requests are temporarily unavailable. Please try again later." };
    // Rate limit keys contain no email or raw IP. Repeated submissions update
    // one record, never reveal whether the address already exists, and send no email.
    const ip = request.headers.get("x-real-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const key = createHash("sha256").update(ip.slice(0, 128)).digest("hex");
    if (!await rateLimitAllow(`adult-contact:${key}`, 5, 60 * 60 * 1000) || !await rateLimitAllow("adult-contact:all", 300, 60 * 60 * 1000)) {
      return { ok: false, status: 429, error: "Too many requests. Please try again later." };
    }
    const attribution = await readTrafficAttribution(request).catch(() => null);
    const selection = parsed.data.quote;
    const quote = selection ? calculateParentQuote(selection.format, selection.minutes) : null;
    if (selection && !quote) return { ok: false, status: 400, error: "This quote is not currently available." };
    const { error } = await db.from("adult_contact_leads").upsert({
      email: parsed.data.email,
      purpose: parsed.data.purpose,
      placement: parsed.data.placement,
      environment: conversionRequestEnvironment(request.headers, attribution?.utmSource ?? null, request.url),
      source_group: sourceGroup(attribution?.utmSource ?? null, attribution?.referrerHost ?? null),
      consent_version: ADULT_CONTACT_CONSENT_VERSION,
      consented_at: new Date().toISOString(),
      ...(selection && quote ? { quote_class_format: selection.format, quote_lesson_minutes: selection.minutes, quote_pack_vnd: quote.pack, quote_pack_lessons: STANDARD_PACK_LESSONS } : {}),
    }, { onConflict: "email,purpose,environment" }).abortSignal(AbortSignal.timeout(4000));
    if (error) return { ok: false, status: 503, error: "Contact requests are temporarily unavailable. Please try again later." };
    return { ok: true };
  } catch {
    return { ok: false, status: 503, error: "Contact requests are temporarily unavailable. Please try again later." };
  }
}
