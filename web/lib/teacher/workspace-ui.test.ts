// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

const route = vi.hoisted(() => ({ pathname: "/teacher/classes", query: "", pendingHref: null as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname, useSearchParams: () => new URLSearchParams(route.query) }));
vi.mock("next/link", async () => {
  const { createContext, useContext } = await import("react");
  const hrefContext = createContext<string>("");
  return {
    default: ({ children, prefetch, scroll, href, ...props }: Record<string, unknown>) => {
      void scroll;
      return createElement("a", { ...props, href, "data-fixture-prefetch": prefetch === false ? "off" : "auto" },
        createElement(hrefContext.Provider, { value: String(href) }, children as never));
    },
    useLinkStatus: () => ({ pending: useContext(hrefContext) === route.pendingHref }),
  };
});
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
  route.pathname = "/teacher/classes"; route.query = ""; route.pendingHref = null;
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

describe("teacher workspace interactions", () => {
  it("expands all retained tools using a keyboard-operable button", async () => {
    await act(async () => root.render(createElement(TeacherWorkspaceNavigation, { teacherTier: "plus" })));
    const button = container.querySelector<HTMLButtonElement>(`button[aria-label="More resources tools"]`)!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    button.focus();
    await act(async () => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector('a[href="/teacher/activity-builder/hotspots"]')?.parentElement?.hidden).toBe(false);
    expect(document.activeElement).toBe(button);
    await act(async () => button.click());
    expect(container.querySelector('a[href="/teacher/activity-builder/hotspots"]')?.parentElement?.hidden).toBe(true);
  });
  it("acknowledges the pending destination without changing the actual active page", async () => {
    const render = async () => act(async () => root.render(createElement(TeacherWorkspaceNavigation, { teacherTier: "plus" })));
    await render();
    route.pendingHref = "/teacher/plan";
    await render();
    const plan = [...container.querySelectorAll<HTMLAnchorElement>('a[href="/teacher/plan"]')].find(a => a.textContent === "Plan")!;
    expect(plan.closest("[data-navigation-pending]")).not.toBeNull();
    expect(plan.hasAttribute("aria-current")).toBe(false);
    expect(container.querySelector('[role="status"]')?.textContent).toMatch(/^Opening /);
    route.pendingHref = "/teacher/tools";
    await render();
    expect(plan.closest("[data-navigation-pending]")).toBeNull();
    const tools = container.querySelector<HTMLAnchorElement>('a[href="/teacher/tools"]')!;
    expect(tools.closest("[data-navigation-pending]")).not.toBeNull();
    route.pathname = "/teacher/tools"; route.pendingHref = null;
    await render();
    expect(tools.getAttribute("aria-current")).toBe("page");
    expect(container.querySelector("[data-navigation-pending]")).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toBe("");
  });

  it("only enables default shell prefetch for a secondary link after focus or hover", async () => {
    await act(async () => root.render(createElement(TeacherWorkspaceNavigation, { teacherTier: "plus" })));
    const open = container.querySelector<HTMLButtonElement>('button[aria-label="More resources tools"]')!;
    await act(async () => open.click());
    const target = container.querySelector<HTMLAnchorElement>('a[href="/teacher/activity-builder/hotspots"]')!;
    const unrelated = container.querySelector<HTMLAnchorElement>('a[href="/teacher/activity-builder/quizzes"]')!;
    expect(target.getAttribute("data-fixture-prefetch")).toBe("off");
    expect(unrelated.getAttribute("data-fixture-prefetch")).toBe("off");
    await act(async () => target.focus());
    expect(target.getAttribute("data-fixture-prefetch")).toBe("auto");
    expect(unrelated.getAttribute("data-fixture-prefetch")).toBe("off");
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
