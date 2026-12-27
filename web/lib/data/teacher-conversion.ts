import "server-only";
import { requireAdminContext } from "@/lib/admin/admin-context";
import type { ConversionEvent } from "@/lib/traffic/conversion";

export type ConversionEnvironment = "production" | "preview" | "qa";
export type ConversionReport = {
  visitors: number;
  events: Partial<Record<ConversionEvent, number>>;
  transitions: { from_event: ConversionEvent; to_event: ConversionEvent; started: number; reached: number }[];
  segments: { dimension: "source" | "landing" | "device"; label: string; event: ConversionEvent; count: number }[];
};
export async function getTeacherConversionReport(environment: ConversionEnvironment, days: number):
  Promise<{ ok: true; report: ConversionReport } | { ok: false; error: string }> {
  const gate = await requireAdminContext();
  if (!gate.ok) return gate;
  const { data, error } = await gate.ctx.service.rpc("teacher_conversion_report", { p_environment: environment, p_days: days });
  if (error || !data) return { ok: false, error: "Conversion reporting unavailable. Check the teacher conversion migration and database connection." };
  return { ok: true, report: data as ConversionReport };
}
