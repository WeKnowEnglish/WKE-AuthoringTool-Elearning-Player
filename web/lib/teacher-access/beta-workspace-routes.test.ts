import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  classes: vi.fn(),
  activities: vi.fn(),
  space: vi.fn(),
  spaceItems: vi.fn(),
  spaceMap: vi.fn(),
  redirect: vi.fn(),
  auth: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/request-auth", () => ({ getRequestAuth: mocks.auth }));
vi.mock("@/components/teacher/TeacherClassesHome", () => ({
  TeacherClassesHome: () => null,
}));
vi.mock("@/components/teacher/TeacherClassesWorkspace", () => ({
  TeacherClassesWorkspace: () => null,
}));
vi.mock("@/lib/data/teacher-classes", () => ({
  listTeacherClasses: mocks.classes,
}));
vi.mock("@/lib/data/studio-activities", () => ({
  listMyStudioActivities: mocks.activities,
}));
vi.mock("@/lib/data/teacher-space", () => ({
  getMyTeacherSpace: mocks.space,
  listMyTeacherSpaceItems: mocks.spaceItems,
  getMySpaceItemIdsByActivity: mocks.spaceMap,
}));
import TeacherClassesPage from "@/app/teacher/(secure)/classes/page";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({
    user: {
      app_metadata: {
        role: "teacher",
        teacher_tier: "light",
        teacher_experience: "beta",
        teacher_access_status: "approved",
      },
    },
  });
  mocks.classes.mockResolvedValue([]);
  mocks.redirect.mockImplementation((path) => {
    throw new Error(`redirect:${path}`);
  });
});
describe("separate beta workspaces", () => {
  it("loads Classes without activity-bank or Classroom Wall queries", async () => {
    const page = await TeacherClassesPage({
      searchParams: Promise.resolve({}),
    });
    expect(page.props.classes).toEqual([]);
    expect(page.props).not.toHaveProperty("activities");
    expect(mocks.classes).toHaveBeenCalledOnce();
    for (const call of [
      mocks.activities,
      mocks.space,
      mocks.spaceItems,
      mocks.spaceMap,
    ])
      expect(call).not.toHaveBeenCalled();
  });
  it("preserves old saved-activity links while redirecting them to My activities", async () => {
    await expect(
      TeacherClassesPage({
        searchParams: Promise.resolve({ bank: "1", activity: "saved-quiz" }),
      }),
    ).rejects.toThrow("redirect:/teacher/activities?activity=saved-quiz");
    expect(mocks.classes).not.toHaveBeenCalled();
  });
  it("keeps beta users on Classes when a legacy Classroom Wall URL is opened", async () => {
    const page = await TeacherClassesPage({
      searchParams: Promise.resolve({ space: "1" }),
    });
    expect(page.props.classes).toEqual([]);
    expect(page.props).not.toHaveProperty("space");
    expect(mocks.space).not.toHaveBeenCalled();
  });
});
