import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

const state = vi.hoisted(() => ({ user: null as unknown, redirects: [] as string[] }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: state.user } }) }
}) }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => {
  state.redirects.push(path);
  throw new Error("NEXT_REDIRECT");
} }));
vi.mock("@/components/auth/AuthShell", () => ({ AuthShell: () => null }));
vi.mock("@/components/auth/PortalLoginPanel", () => ({ PortalLoginPanel: () => null }));
import StudentsLandingPage from "@/app/students/page";

describe("student doorway route", () => {
  beforeEach(() => { state.user = null; state.redirects.length = 0; });
  it("sends an existing primary or secondary student to the saved band", async () => {
    for (const [band, path] of [["a1", "/primary"], ["a2", "/secondary"]] as const) {
      state.user = { app_metadata: {role:"student"}, user_metadata: {learning_band:band} };
      await expect(StudentsLandingPage({})).rejects.toThrow("NEXT_REDIRECT");
      expect(state.redirects.at(-1)).toBe(path);
    }
  });
  it("honors safe next but rejects external, backslash, teacher and doorway-loop next paths", async () => {
    state.user = { app_metadata: {role:"student"}, user_metadata: {learning_band:"a2"} };
    for (const [next, path] of [
      ["/secondary/homework/item", "/secondary/homework/item"],
      ["//external.invalid", "/secondary"],
      ["/\\external.invalid", "/secondary"],
      ["/teacher/classes", "/secondary"],
      ["/students?next=%2Fprimary", "/secondary"],
      ["/primary/login", "/secondary"],
    ]) {
      await expect(StudentsLandingPage({ searchParams:Promise.resolve({next}) })).rejects.toThrow("NEXT_REDIRECT");
      expect(state.redirects.at(-1)).toBe(path);
    }
  });
  it("keeps signed-out and teacher-mismatch users at a student-only sign-in", async () => {
    for (const user of [null, { app_metadata:{role:"teacher"} }]) {
      state.user = user;
      const view = await StudentsLandingPage({ searchParams:Promise.resolve({next:"/join-class"}) });
      const panel = (view as ReactElement<{children:ReactElement<{studentOnly:boolean;simpleStudentDoor:boolean;nextPath:string}>[]}>).props.children[1];
      expect(panel.props.studentOnly).toBe(true);
      expect(panel.props.simpleStudentDoor).toBe(true);
      expect(panel.props.nextPath).toBe("/join-class");
      expect(state.redirects).toEqual([]);
    }
  });
});
