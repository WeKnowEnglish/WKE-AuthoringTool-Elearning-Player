import { beforeEach, describe, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/request-auth", () => ({ getRequestAuth: auth }));
import { loadBetaTeachingWork } from "./teacher-beta-home";
const user = {
  id: "teacher-one",
  app_metadata: {
    role: "teacher",
    teacher_access_status: "approved",
    teacher_tier: "light",
    teacher_experience: "beta",
  },
};
function query(result: unknown) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const method of ["select", "eq", "in", "order", "limit", "not"])
    q[method] = vi.fn(() => q);
  q.then = vi.fn((resolve: (value: unknown) => void) =>
    Promise.resolve(result).then(resolve),
  );
  return q;
}
beforeEach(() => vi.clearAllMocks());
describe("teacher-owned Beta work queue", () => {
  it("checks role before accessing class work", async () => {
    const from = vi.fn();
    auth.mockResolvedValue({ user: null, supabase: { from } });
    await expect(loadBetaTeachingWork(["class"])).rejects.toThrow(
      "Teacher authentication",
    );
    expect(from).not.toHaveBeenCalled();
  });
  it("does not query homework without an active class", async () => {
    const from = vi.fn();
    auth.mockResolvedValue({ user, supabase: { from } });
    expect(await loadBetaTeachingWork([])).toEqual({
      items: [],
      hasAssignedWork: false,
    });
    expect(from).not.toHaveBeenCalled();
  });
  it("scopes work to this teacher and active classes, counting unique finished responses", async () => {
    const recent = query({
      data: [
        { id: "hw", class_id: "class", title: "Colours", status: "draft" },
      ],
      error: null,
    });
    const assigned = query({ data: [{ id: "older-assignment" }], error: null });
    const finished = query({
      data: [
        { homework_id: "hw", student_id: "one" },
        { homework_id: "hw", student_id: "one" },
      ],
      error: null,
    });
    const from = vi
      .fn()
      .mockReturnValueOnce(recent)
      .mockReturnValueOnce(assigned)
      .mockReturnValueOnce(finished);
    auth.mockResolvedValue({ user, supabase: { from } });
    const result = await loadBetaTeachingWork(["class"]);
    expect(recent.eq).toHaveBeenCalledWith("teacher_id", "teacher-one");
    expect(assigned.eq).toHaveBeenCalledWith("teacher_id", "teacher-one");
    expect(recent.in).toHaveBeenCalledWith("class_id", ["class"]);
    expect(finished.in).toHaveBeenCalledWith("homework_id", ["hw"]);
    expect(finished.not).toHaveBeenCalledWith("finished_at", "is", null);
    expect(result.hasAssignedWork).toBe(true);
    expect(result.items[0].responses).toBe(1);
  });
  it("fails explicitly rather than reporting zero responses on database errors", async () => {
    const recent = query({ data: [{ id: "hw" }], error: null });
    const assigned = query({ data: [], error: null });
    const finished = query({ data: null, error: new Error("Unavailable") });
    auth.mockResolvedValue({
      user,
      supabase: {
        from: vi
          .fn()
          .mockReturnValueOnce(recent)
          .mockReturnValueOnce(assigned)
          .mockReturnValueOnce(finished),
      },
    });
    await expect(loadBetaTeachingWork(["class"])).rejects.toThrow(
      "Unavailable",
    );
  });
});
