import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/link", () => ({
  default: ({
    children,
    prefetch: _prefetch,
    ...props
  }: Record<string, unknown>) => createElement("a", props, children as never),
}));
const state = vi.hoisted(() => ({ pathname: "/teacher/beta", search: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useSearchParams: () => new URLSearchParams(state.search),
}));
vi.mock("@/lib/live-game/diagnostics/client", () => ({
  beginLiveGameDiagnosticJourney: vi.fn(),
}));
import { TeacherPrimaryTabs } from "@/components/teacher/TeacherPrimaryTabs";
describe("simplified teacher beta navigation", () => {
  it("puts teaching tasks up front for Beta accounts", () => {
    const html = renderToStaticMarkup(
      createElement(TeacherPrimaryTabs, { teacherTier: "light", isBeta: true }),
    );
    for (const label of [
      "Start here",
      "Live teaching",
      "Classes",
      "WKE Library",
      "Create",
      "My activities",
      "Help / Inbox",
    ])
      expect(html).toContain(label);
    for (const label of [
      "Go live",
      "Trial availability",
      "Course map",
      "Lexicon review",
    ])
      expect(html).not.toContain(label);
  });
  it("retains full administrator navigation", () => {
    const html = renderToStaticMarkup(
      createElement(TeacherPrimaryTabs, { teacherTier: "plus", isAdmin: true }),
    );
    expect(html).toContain("Admin");
    expect(html).toContain("Go live");
  });
  it("keeps ordinary Light accounts out of the Beta navigation", () => {
    const html = renderToStaticMarkup(
      createElement(TeacherPrimaryTabs, { teacherTier: "light" }),
    );
    expect(html).toContain("Classroom");
    expect(html).not.toContain("Start here");
  });
  it("marks the activity bank separately from Classes", () => {
    state.pathname = "/teacher/activities";
    state.search = "";
    const html = renderToStaticMarkup(
      createElement(TeacherPrimaryTabs, { teacherTier: "light", isBeta: true }),
    );
    expect(html).toMatch(
      /href="\/teacher\/activities"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/teacher\/activities"/,
    );
    expect(html).not.toMatch(
      /href="\/teacher\/classes"[^>]*aria-current="page"/,
    );
  });
});
