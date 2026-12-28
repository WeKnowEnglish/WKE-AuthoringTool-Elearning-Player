import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ client: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.client }));
import { savePrimaryA2AssessmentAttempt } from "./assessment-attempt";
import { PRIMARY_A2_ASSESSMENT_PILOT, listAssessmentParts } from "@/lib/assessment";

function fixture({ existing = true, submitted = false, race = false, insertConflict = false } = {}) {
  const part = listAssessmentParts(PRIMARY_A2_ASSESSMENT_PILOT)[0]!;
  const saved = { id: "canonical-attempt", status: submitted ? "submitted" : "in_progress", active_part_id: part.id, responses: { [part.id]: { original: "actual saved evidence" } }, started_at: "2026-12-28T00:00:00Z", updated_at: "revision-1", submitted_at: submitted ? "2026-12-28T01:00:00Z" : null };
  const updates = vi.fn(), inserts = vi.fn(), completions = vi.fn(), filters: unknown[][] = [];
  const from = vi.fn((table: string) => {
    let values: Record<string, unknown> | null = null;
    const chain = {
      select: () => chain,
      eq: (key: string, value: unknown) => { filters.push([key, value]); return chain; },
      maybeSingle: async () => ({ data: table === "class_homework" ? { id: "assignment", class_id: "class", status: "assigned", payload: { type: "primary_a2_assessment", definitionId: "primary-a2-exit-pilot", contentVersion: PRIMARY_A2_ASSESSMENT_PILOT.contentVersion, title: "Assessment", itemCount: 20, frozenAt: "2026-12-28T00:00:00Z" } } : existing ? saved : null, error: null }),
      update: (row: Record<string, unknown>) => { values = row; updates(row); return chain; },
      insert: (row: Record<string, unknown>) => { values = row; inserts(row); return chain; },
      upsert: (row: unknown) => { completions(row); return { data: null, error: null }; },
      single: async () => ({ data: race || insertConflict ? null : { ...saved, ...values, updated_at: "revision-2" }, error: race ? { message: "Conditional update matched no rows" } : insertConflict ? { message: "Duplicate attempt" } : null }),
    }; return chain;
  });
  mocks.client.mockResolvedValue({ auth: { getUser: async () => ({ data: { user: { id: "learner", app_metadata: { role: "student" } } } }) }, from, rpc: async () => ({ data: [{ class_id: "class" }], error: null }) });
  const input = { homeworkId: "assignment", activePartId: part.id, responses: {}, expectedUpdatedAt: existing ? saved.updated_at : null };
  return { saved, input, updates, inserts, completions, filters };
}
describe("assessment draft revision and final retry", () => {
  beforeEach(() => vi.clearAllMocks());
  it("refuses stale drafts before mutation", async () => {
    const f = fixture();
    expect(await savePrimaryA2AssessmentAttempt({ ...f.input, expectedUpdatedAt: "old" })).toMatchObject({ ok: false, error: expect.stringContaining("newer assessment draft") });
    expect(f.updates).not.toHaveBeenCalled();
  });
  it("compares revision and status in the actual draft update", async () => {
    const f = fixture();
    expect(await savePrimaryA2AssessmentAttempt(f.input)).toMatchObject({ ok: true, attempt: { status: "in_progress", updatedAt: "revision-2" } });
    expect(f.filters).toContainEqual(["updated_at", "revision-1"]);
    expect(f.filters).toContainEqual(["status", "in_progress"]);
    expect(f.filters).toContainEqual(["student_id", "learner"]);
    expect(f.updates).toHaveBeenCalledWith(expect.objectContaining({ responses: {} }));
  });
  it("does not report a racing conditional update as saved", async () => {
    const f = fixture({ race: true });
    expect(await savePrimaryA2AssessmentAttempt(f.input)).toMatchObject({ ok: false });
  });
  it("inserts a new attempt without overwriting a concurrent insert", async () => {
    const f = fixture({ existing: false, insertConflict: true });
    expect(await savePrimaryA2AssessmentAttempt(f.input)).toMatchObject({ ok: false });
    expect(f.inserts).toHaveBeenCalledOnce(); expect(f.updates).not.toHaveBeenCalled();
  });
  it("returns authoritative submitted evidence after a lost receipt", async () => {
    const f = fixture({ submitted: true });
    expect(await savePrimaryA2AssessmentAttempt({ ...f.input, submit: true })).toMatchObject({ ok: true, attempt: { status: "submitted" } });
    expect(f.updates).not.toHaveBeenCalled(); expect(f.completions).not.toHaveBeenCalled();
  });
  it("finalizes with the same conditional status/revision guard", async () => {
    const f = fixture();
    expect(await savePrimaryA2AssessmentAttempt({ ...f.input, submit: true })).toMatchObject({ ok: true, attempt: { status: "submitted" } });
    expect(f.updates).toHaveBeenCalledWith(expect.objectContaining({ status: "submitted" }));
    expect(f.filters).toContainEqual(["updated_at", "revision-1"]);
    expect(f.completions).toHaveBeenCalledOnce();
  });
});
