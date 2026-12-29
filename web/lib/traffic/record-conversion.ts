import "server-only";
import { headers } from "next/headers";
import { readTrafficAttribution } from "./read-attribution";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { conversionRequestEnvironment, deviceGroup, publicPageGroup, sourceGroup, type ConversionEvent } from "./conversion";

export async function conversionContext(request?: Request) {
  try {
    const [attr, h] = await Promise.all([readTrafficAttribution(request), request ? Promise.resolve(request.headers) : headers()]);
    if (!attr || !/^[0-9a-f-]{16,64}$/i.test(attr.visitorId)) return null;
    return {
      visitor_id: attr.visitorId,
      environment: conversionRequestEnvironment(h, attr.utmSource, request?.url),
      landing_group: publicPageGroup(attr.landingPath) ?? (attr.landingPath === "/login" || attr.landingPath === "/teacher/signup" ? "signup entry" : "other"),
      source_group: sourceGroup(attr.utmSource, attr.referrerHost),
      device_group: deviceGroup(h.get("user-agent") ?? ""),
    };
  } catch { return null; }
}
export type ConversionContext = NonNullable<Awaited<ReturnType<typeof conversionContext>>>;
export async function recordConversion(event: ConversionEvent, context?: ConversionContext | null) {
  try {
    const ctx = context === undefined ? await conversionContext() : context;
    const db = createServiceRoleSupabase();
    if (!ctx || !db) return;
    const { error } = await db.from("teacher_conversion_events").upsert(
      { ...ctx, event }, { onConflict: "visitor_id,environment,event", ignoreDuplicates: true },
    ).abortSignal(AbortSignal.timeout(1500));
    if (error) console.warn("[teacher-conversion] write failed", error.code);
  } catch { /* Analytics must not interfere with signup. */ }
}
