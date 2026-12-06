import "server-only";
import { requireAdminContext } from "@/lib/admin/admin-context";

export type HistoryCategory = "all" | "teacher" | "student";
export type HistoryRow = { id: string; created_at: string; action: string; target_type: string; target_id: string | null; target_email: string | null; metadata: Record<string, unknown> };
export const HISTORY_PAGE_SIZE = 40;

export async function listAdminHistory(input: { category: HistoryCategory; page: number }) {
  const gate = await requireAdminContext();
  if (!gate.ok) return gate;
  const page = Math.max(1, Math.min(10000, Math.floor(input.page) || 1));
  let query = gate.ctx.service.from("admin_audit_log")
    .select("id,created_at,action,target_type,target_id,target_email,metadata")
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  if (input.category === "student") query = query.eq("target_type", "student");
  if (input.category === "teacher") query = query.in("target_type", ["teacher", "teacher_access_request"]);
  const { data, error } = await query.range((page - 1) * HISTORY_PAGE_SIZE, page * HISTORY_PAGE_SIZE);
  if (error) return { ok: false as const, error: "History could not be loaded. Please try again." };
  return { ok: true as const, events: (data ?? []).slice(0, HISTORY_PAGE_SIZE) as HistoryRow[], hasMore: (data?.length ?? 0) > HISTORY_PAGE_SIZE };
}
