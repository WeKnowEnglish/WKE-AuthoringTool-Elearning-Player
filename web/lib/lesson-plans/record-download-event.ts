import "server-only";

import { conversionContext, recordConversion } from "@/lib/traffic/record-conversion";
import { conversionRequestEnvironment } from "@/lib/traffic/conversion";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { attributionDbFields, type TrafficAttribution } from "@/lib/traffic/attribution";

export type ResourceDownloadStatus = "success" | "unauthorized" | "not_found" | "error";

export type ResourceDownloadEventInput = {
  email: string | null;
  resourceId: string;
  filename: string | null;
  byteSize: number | null;
  status: ResourceDownloadStatus;
  userAgent: string | null;
  attribution: TrafficAttribution | null;
};

/** Best-effort. A tracking failure must not block the file response. */
export async function recordResourceDownloadEvent(input: ResourceDownloadEventInput, request: Request): Promise<void> {
  const environment = conversionRequestEnvironment(request.headers, input.attribution?.utmSource ?? new URL(request.url).searchParams.get("utm_source"), request.url);
  const milestone = conversionContext(request).then(ctx => recordConversion(input.status === "success" ? "download_delivered" : "download_delivery_failed", ctx)).catch(() => {});
  try { await Promise.all([persist(input, environment), milestone]); } catch { /* Never prevent delivery. */ }
}
async function persist(input: ResourceDownloadEventInput, environment: "production" | "preview" | "qa"): Promise<void> {
  try {
    const admin = createServiceRoleSupabase();
    if (!admin) return;

    const resourceId = input.resourceId.trim().slice(0, 120) || "unknown";
    const fields = {
      email: input.email?.trim().toLowerCase().slice(0, 320) || null,
      resource_id: resourceId,
      filename: input.filename?.slice(0, 180) ?? null,
      byte_size: input.byteSize,
      status: input.status,
      user_agent: input.userAgent?.slice(0, 512) ?? null,
      ...attributionDbFields(input.attribution),
    };
    let { error } = await admin.from("resource_download_events").insert({ ...fields, environment }).abortSignal(AbortSignal.timeout(1500));
    if (error && /environment/i.test(error.message) && /schema cache|column/i.test(error.message)) {
      ({ error } = await admin.from("resource_download_events").insert(fields).abortSignal(AbortSignal.timeout(1500)));
    }
    if (error && !/resource_download_events|schema cache/i.test(error.message)) {
      console.error("resource_download_events insert failed", error.code);
    }
  } catch {
    console.error("resource_download_events insert failed");
  }
}
