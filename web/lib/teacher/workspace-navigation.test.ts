import { describe, expect, it } from "vitest";
import { activeTeacherDestination, teacherWorkspaceNavigation } from "./workspace-navigation";

const groups = (teacherTier: "light" | "plus", isBeta = false, isAdmin = false) =>
  teacherWorkspaceNavigation({ teacherTier, isBeta, isAdmin });
const paths = (value: ReturnType<typeof groups>) => value.flatMap(group => group.links.map(link => link.href));

describe("shared teacher destination inventory", () => {
  it("retains every existing full teacher destination", () => {
    expect(paths(groups("plus"))).toEqual(expect.arrayContaining([
      "/teacher", "/teacher/classes", "/teacher/classes?space=1", "/teacher/availability", "/teacher/plan", "/teacher/students", "/teacher/activities",
      "/teacher/activity-builder/library", "/teacher/activity-builder/tracks",
      "/teacher/activity-builder/vocabulary-lists", "/teacher/activity-builder/quizzes",
      "/teacher/activity-builder/hotspots", "/teacher/activity-builder",
      "/teacher/libraries/course-map", "/teacher/media", "/teacher/dictionary/review",
      "/teacher/grammar", "/teacher/virtual-classroom/host", "/teacher/messages", "/teacher/tools",
    ]));
    expect(paths(groups("plus"))).not.toContain("/live-game/host");
  });
  it("keeps Light, Beta and Admin boundaries distinct", () => {
    const light = paths(groups("light"));
    const beta = paths(groups("light", true));
    expect(light).not.toContain("/teacher/virtual-classroom/host");
    expect(light).not.toContain("/teacher/dictionary/review");
    expect(light).not.toContain("/teacher/beta/live");
    expect(beta).toEqual(expect.arrayContaining(["/teacher/beta/live", "/teacher", "/teacher/beta/create", "/teacher/activities"]));
    expect(beta).not.toContain("/teacher/classes?space=1");
    expect(beta).not.toContain("/teacher/admin");
    expect(beta).toContain("/teacher/tools");
    expect(light).toContain("/teacher/tools");
    expect(paths(groups("plus", false, true))).toEqual(expect.arrayContaining(["/teacher/admin", "/teacher/media/comic"]));
    expect(paths(groups("plus"))).not.toContain("/teacher/media/comic");
  });
  it("selects the most specific route and preserves query and legacy destinations", () => {
    expect(activeTeacherDestination(groups("light", true), "/teacher/tools", "")).toBe("/teacher/tools");
    expect(activeTeacherDestination(groups("plus"), "/teacher/classes", "space=1")).toBe("/teacher/classes?space=1");
    expect(activeTeacherDestination(groups("plus"), "/teacher/classes/id", "tab=lesson")).toBe("/teacher/plan");
    expect(activeTeacherDestination(groups("plus"), "/teacher/media/comic", "")).toBe("/teacher/media");
    expect(activeTeacherDestination(groups("plus", false, true), "/teacher/media/comic", "")).toBe("/teacher/media/comic");
    expect(activeTeacherDestination(groups("light", true), "/teacher/activity-builder/vocabulary-lists", "")).toBe("/teacher/beta/create");
    expect(activeTeacherDestination(groups("light", true), "/teacher/classes", "bank=1")).toBe("/teacher/activities");
    expect(activeTeacherDestination(groups("plus"), "/teacher/activity-builder/learning-tracks", "")).toBe("/teacher/activity-builder/tracks");
  });
});
