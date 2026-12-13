// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
const mocks = vi.hoisted(() => ({ refresh: vi.fn(), assignment: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) =>
    createElement("a", props, children as never),
}));
vi.mock("@/components/teacher/AssignStudioActivityHomeworkOverlay", () => ({
  AssignStudioActivityHomeworkOverlay: (props: unknown) => {
    mocks.assignment(props);
    return createElement("div", { role: "dialog" }, "Assign homework");
  },
}));
import { TeacherActivitiesWorkspace } from "@/components/teacher/TeacherActivitiesWorkspace";
import type { StudioActivitySummary } from "@/lib/studio-activities/load";
const activities: StudioActivitySummary[] = [
  {
    id: "quiz",
    title: "School quick check",
    format: "multiple_choice",
    playPath: "/pilots/games-mc-quiz?activity=quiz",
    bankPath: "/teacher/activities?activity=quiz",
    created_at: "2026-12-05",
    updated_at: "2026-12-05",
    source: {},
  },
  {
    id: "cards",
    title: "Animal cards",
    format: "flashcards",
    playPath: "/pilots/games-flashcards?activity=cards",
    bankPath: "/teacher/activities?activity=cards",
    created_at: "2026-12-05",
    updated_at: "2026-12-05",
    source: {},
  },
];
let root: Root, container: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(props = {}) {
  await act(async () =>
    root.render(
      createElement(TeacherActivitiesWorkspace, {
        activities,
        classes: [{ id: "own-class", title: "Grade 4" }],
        ...props,
      }),
    ),
  );
}
describe("private activity workspace", () => {
  it("filters saved work and opens assignment for the chosen activity and owned classes", async () => {
    await render();
    const select = container.querySelector("select")!;
    await act(async () => {
      select.value = "flashcards";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(container.textContent).toContain("Animal cards");
    expect(container.textContent).not.toContain("School quick check");
    const assign = Array.from(container.querySelectorAll("button")).find(
      (node) => node.textContent?.startsWith("Assign"),
    )!;
    await act(async () => assign.click());
    expect(mocks.assignment).toHaveBeenCalledWith(
      expect.objectContaining({
        activityId: "cards",
        classes: [{ id: "own-class", title: "Grade 4" }],
      }),
    );
    expect(container.textContent).not.toContain("Teacher tools");
    expect(container.textContent).not.toContain("Private Classes");
  });
  it("reports a failed load instead of displaying a misleading empty bank", async () => {
    await render({ activities: [], loadError: true });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "could not be loaded",
    );
    expect(container.textContent).not.toContain("You have no saved activities");
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });
});
