// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

const route = vi.hoisted(() => ({ pathname: "/teacher/classes", query: "" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname, useSearchParams: () => new URLSearchParams(route.query) }));
vi.mock("next/link", () => ({ default: ({ children, prefetch: _prefetch, scroll: _scroll, ...props }: Record<string, unknown>) => { void _prefetch; void _scroll; return createElement("a", props, children as never); } }));
vi.mock("@/lib/live-game/diagnostics/client", () => ({ beginLiveGameDiagnosticJourney: vi.fn() }));
vi.mock("@/components/teacher/ClassRosterTable", () => ({ ClassRosterTable: () => createElement("p", null, "Roster fixture") }));
vi.mock("@/components/teacher/class-hub/ClassHomeworkPanel", async () => {
  const { useState } = await import("react");
  return { ClassHomeworkPanel: () => {
    const [value, setValue] = useState("");
    return createElement("input", { "aria-label": "Homework draft", value, onChange: (event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value) });
  } };
});
import { TeacherWorkspaceNavigation } from "@/components/teacher/workspace/TeacherWorkspaceNavigation";
import { StudentsHomeworkTab } from "@/components/teacher/class-hub/StudentsHomeworkTab";

let container: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  route.pathname = "/teacher/classes"; route.query = "";
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

describe("teacher workspace interactions", () => {
  it("expands all retained tools using a keyboard-operable button", async () => {
    await act(async () => root.render(createElement(TeacherWorkspaceNavigation, { teacherTier: "plus" })));
    const button = [...container.querySelectorAll("button")].find(item => item.textContent?.includes("Activity Builder"))!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    button.focus();
    await act(async () => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector('a[href="/teacher/activity-builder/hotspots"]')?.parentElement?.hidden).toBe(false);
    expect(document.activeElement).toBe(button);
    await act(async () => button.click());
    expect(container.querySelector('a[href="/teacher/activity-builder/hotspots"]')?.parentElement?.hidden).toBe(true);
  });
  it("keeps a homework draft mounted when moving between Roster and Homework", async () => {
    function StudentViews() {
      const [view, changeView] = useState<"roster" | "homework">("roster");
      return createElement(StudentsHomeworkTab, {
      classId: "synthetic", archived: false, teacherTier: "light", roster: [], masteryByStudentId: {}, pendingSentencesByStudentId: {},
      pendingSentenceTotal: 0, wordPacks: [], homework: [], packQuizzes: [], packFlashcardSets: [], studioActivities: [], homeworkTrackDrafts: [], homeworkCompletions: [],
        view, onViewChange: changeView,
      });
    }
    await act(async () => root.render(createElement(StudentViews)));
    const click = async (text: string) => act(async () => [...container.querySelectorAll("button")].find(item => item.textContent === text)!.click());
    await click("Homework");
    const draft = container.querySelector('input[aria-label="Homework draft"]') as HTMLInputElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(draft, "Synthetic draft");
      draft.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(draft.closest("[hidden]")).toBeNull();
    await click("Roster");
    expect(draft.closest("[hidden]")).not.toBeNull();
    await click("Homework");
    expect(draft.closest("[hidden]")).toBeNull();
    expect(container.querySelector('input[aria-label="Homework draft"]')).toBe(draft);
    expect(draft.value).toBe("Synthetic draft");
  });
});
