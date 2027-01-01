import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ session: vi.fn(), admin: vi.fn(), invalidate: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.invalidate }));
vi.mock("@/lib/auth/student-action-auth-server", () => ({ resolveStudentActionSession: mocks.session }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: mocks.admin }));
import { saveHomeworkCollectionAttempt } from "./homework-collection-attempt";
import { seedBlankGradedCollection, seedGradedPartFromKind } from "@/lib/activity-tracks/seed-graded";
import { buildGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";

// This fake models transport/query results, never the authorization or scorer.
// Those decisions run in the real server action used by the homework player.
function fixture() {
  const track = seedBlankGradedCollection({ trackId: "synthetic-track", title: "Synthetic assessment", level: "primary" });
  const segment = seedGradedPartFromKind({ kind: "multiple_choice", order: 1, level: "primary" });
  if (!segment || segment.source.type !== "homework_part" || segment.source.part.kind !== "multiple_choice") throw Error("Expected synthetic MC segment");
  const part = segment.source.part;
  part.questions = [{ id: "question", prompt: "Synthetic prompt", options: [{ id: "right", text: "A" }, { id: "wrong", text: "B" }], correctOptionId: "right" }];
  track.parts = [segment];
  const document = buildGradedTrackFreezeDocument(track);
  const homework = { id: "synthetic-homework", class_id: "synthetic-class", status: "assigned", target_student_ids: null as string[] | null,
    payload: { type: "graded_track", title: document.title, sectionCount: 1, level: "primary", originTemplateId: document.originTemplateId, document, frozenAt: "2027-01-01T00:00:00Z" } };
  const state = {
    member: true, membershipError: false, homeworkError: false, readError: false, compareLost: false,
    insertConflict: false, rpcError: false, invalidReceipt: false,
    existing: null as Record<string, unknown> | null,
  };
  const writes = vi.fn(), filters: Array<[string, unknown]> = [];
  const from = vi.fn((table: string) => {
    let pending: Record<string, unknown> | null = null;
    const result = async () => {
      if (table === "class_homework") return { data: homework, error: state.homeworkError ? { message: "Synthetic unavailable" } : null };
      if (!pending) return { data: state.existing, error: state.readError ? { message: "Synthetic unavailable" } : null };
      if (state.insertConflict) return { data: null, error: { code: "23505", message: "Synthetic insert race" } };
      if (state.compareLost) return { data: null, error: null };
      state.existing = { id: "synthetic-attempt", ...pending };
      return { data: state.existing, error: null };
    };
    const chain = { select: () => chain, eq: (key: string, value: unknown) => { filters.push([key, value]); return chain; },
      maybeSingle: result, single: result,
      insert: (row: Record<string, unknown>) => { pending = row; writes("insert", row); return chain; },
      update: (row: Record<string, unknown>) => { pending = row; writes("update", row); return chain; } };
    return chain;
  });
  const rpc = vi.fn(async (name: string, input?: Record<string, unknown>) => {
    if (name === "student_class_memberships") return { data: state.member ? [{ class_id: homework.class_id }] : [], error: state.membershipError ? { message: "Synthetic membership outage" } : null };
    if (name !== "finalize_homework_collection_attempt") throw Error("Unexpected synthetic RPC");
    if (state.rpcError) return { data: null, error: { message: "Synthetic finalization outage" } };
    const duplicate = state.existing?.status === "submitted";
    state.existing = duplicate ? state.existing : { id: "synthetic-attempt", homework_id: homework.id, student_id: "synthetic-learner", status: "submitted", content: input?.p_content, auto_score: input?.p_auto_score, auto_max_score: input?.p_auto_max_score, manual_max_score: input?.p_manual_max_score, submitted_at: "2027-01-01T00:00:00Z", updated_at: "2027-01-01T00:00:00Z" };
    return { data: { attempt: state.existing, receipt: state.invalidReceipt ? null : { homeworkId: homework.id, format: "graded_track", status: "submitted", submittedAt: "2027-01-01T00:00:00Z", completedAt: "2027-01-01T00:00:00Z", duplicate, reconciled: false } }, error: null };
  });
  const supabase = { from, rpc };
  mocks.session.mockResolvedValue({ ok: true, user: { id: "synthetic-learner", app_metadata: { role: "student" } }, supabase });
  mocks.admin.mockReturnValue(supabase);
  const input = { homeworkId: homework.id, responses: { [part.id]: { correct: 999, answers: { question: "right" } } }, expectedUpdatedAt: null };
  return { state, homework, writes, filters, from, rpc, input, partId: part.id };
}
beforeEach(() => vi.resetAllMocks());
it("uses the authenticated identity, frozen answer key and computed totals at finalization", async () => {
  const f = fixture();
  const result = await saveHomeworkCollectionAttempt({ ...f.input, submit: true });
  expect(result).toMatchObject({ ok: true, attempt: { studentId: "synthetic-learner", autoScore: 1, autoMaxScore: 1 } });
  expect(f.rpc).toHaveBeenCalledWith("finalize_homework_collection_attempt", expect.objectContaining({ p_auto_score: 1, p_auto_max_score: 1, p_manual_max_score: 0, p_item_count: 1 }));
  expect(f.filters).toContainEqual(["student_id", "synthetic-learner"]);
  expect(mocks.admin).not.toHaveBeenCalled();
});
it("requires a saved answer before submission and keeps an answered wrong attempt at zero", async () => {
  const f = fixture();
  expect(await saveHomeworkCollectionAttempt({ ...f.input, responses: {}, submit: true })).toMatchObject({ ok: false });
  expect(f.rpc.mock.calls.filter(([name]) => name === "finalize_homework_collection_attempt")).toHaveLength(0);
  expect(await saveHomeworkCollectionAttempt({ ...f.input, responses: { [f.partId]: { correct: 999, answers: { question: "wrong" } } }, submit: true }))
    .toMatchObject({ ok: true, attempt: { autoScore: 0, autoMaxScore: 1 } });
});
it.each(["unenrolled", "untargeted", "empty-targets", "unassigned"])("denies %s before creating a privileged client or finalizing", async reason => {
  const f = fixture();
  if (reason === "unenrolled") f.state.member = false;
  if (reason === "untargeted") f.homework.target_student_ids = ["different-synthetic-learner"];
  if (reason === "empty-targets") f.homework.target_student_ids = [];
  if (reason === "unassigned") f.homework.status = "draft";
  expect(await saveHomeworkCollectionAttempt({ ...f.input, submit: true })).toMatchObject({ ok: false, errorCode: reason === "unassigned" ? "student_homework_unavailable" : "student_homework_forbidden" });
  expect(f.writes).not.toHaveBeenCalled(); expect(mocks.admin).not.toHaveBeenCalled();
  expect(f.rpc.mock.calls.filter(([name]) => name === "finalize_homework_collection_attempt")).toHaveLength(0);
});
it("returns expired sign-in without any homework or membership access", async () => {
  const f = fixture(); mocks.session.mockResolvedValue({ ok: false, errorCode: "student_session_required", recovery: "sign_in" });
  expect(await saveHomeworkCollectionAttempt(f.input)).toMatchObject({ ok: false, recovery: "sign_in" });
  expect(f.from).not.toHaveBeenCalled(); expect(f.rpc).not.toHaveBeenCalled(); expect(mocks.admin).not.toHaveBeenCalled();
});
it.each(["homeworkError", "membershipError"] as const)("fails closed on %s with a retry result", async field => {
  const f = fixture(); f.state[field] = true;
  expect(await saveHomeworkCollectionAttempt(f.input)).toMatchObject({ ok: false, errorCode: "student_homework_service_unavailable", recovery: "retry" });
  expect(f.writes).not.toHaveBeenCalled(); expect(mocks.admin).not.toHaveBeenCalled();
});
it("preserves another device's newer draft and rejects stale submission", async () => {
  const f = fixture(); f.state.existing = { id: "synthetic-attempt", status: "in_progress", updated_at: "2027-01-01T00:00:01Z", content: { version: 1, parts: {} } };
  const before = structuredClone(f.state.existing);
  expect(await saveHomeworkCollectionAttempt(f.input)).toMatchObject({ ok: false, staleDraft: true });
  expect(await saveHomeworkCollectionAttempt({ ...f.input, submit: true })).toMatchObject({ ok: false, staleDraft: true });
  expect(f.writes).not.toHaveBeenCalled(); expect(f.state.existing).toEqual(before);
});
it("requires all conditional update guards and reports a lost comparison without false success", async () => {
  const f = fixture(); f.state.existing = { id: "synthetic-attempt", status: "in_progress", updated_at: "2027-01-01T00:00:01Z" }; f.state.compareLost = true;
  expect(await saveHomeworkCollectionAttempt({ ...f.input, expectedUpdatedAt: String(f.state.existing.updated_at) })).toMatchObject({ ok: false, staleDraft: true });
  expect(f.filters).toEqual(expect.arrayContaining([["id", "synthetic-attempt"], ["status", "in_progress"], ["updated_at", "2027-01-01T00:00:01Z"]]));
  expect(mocks.invalidate).not.toHaveBeenCalled();
});
it("treats a competing first insert as stale rather than overwriting it", async () => {
  const f = fixture(); f.state.insertConflict = true;
  expect(await saveHomeworkCollectionAttempt(f.input)).toMatchObject({ ok: false, staleDraft: true });
  expect(mocks.invalidate).not.toHaveBeenCalled();
});
it("does not replace submitted evidence with a later draft", async () => {
  const f = fixture(); expect(await saveHomeworkCollectionAttempt({ ...f.input, submit: true })).toMatchObject({ ok: true });
  const submitted = structuredClone(f.state.existing);
  expect(await saveHomeworkCollectionAttempt({ ...f.input, responses: {} })).toMatchObject({ ok: true, attempt: { status: "submitted", autoScore: 1 } });
  expect(f.writes).not.toHaveBeenCalled(); expect(f.state.existing).toEqual(submitted);
});
it.each(["rpcError", "invalidReceipt"] as const)("keeps %s retryable and never reports an unconfirmed submission as saved", async field => {
  const f = fixture(); f.state[field] = true;
  expect(await saveHomeworkCollectionAttempt({ ...f.input, submit: true })).toMatchObject({ ok: false });
  expect(mocks.invalidate).not.toHaveBeenCalled();
  f.state[field] = false;
  expect(await saveHomeworkCollectionAttempt({ ...f.input, submit: true })).toMatchObject({ ok: true, attempt: { status: "submitted", autoScore: 1 } });
});
