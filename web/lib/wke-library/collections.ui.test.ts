// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
const mocks = vi.hoisted(() => ({
  fork: vi.fn(),
  published: vi.fn(),
  mine: vi.fn(),
  push: vi.fn(),
  assign: vi.fn(),
  seed: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) =>
    createElement("a", props, children as never),
}));
vi.mock("next/image", () => ({
  default: ({
    fill: _fill,
    unoptimized: _unoptimized,
    ...props
  }: Record<string, unknown>) => createElement("img", props),
}));
vi.mock("@/lib/actions/wke-library", () => ({
  forkWkeLibraryItemToBank: mocks.fork,
  listAvailableWkeLibraryItems: mocks.published,
  listMyWkeLibrarySubmissions: mocks.mine,
  stageWkeLibraryCollections: mocks.seed,
  listPendingWkeLibrarySubmissions: vi.fn().mockResolvedValue([]),
  seedWkeLibraryFromFixtures: vi.fn(),
  retireWkeLibraryItem: vi.fn(),
  withdrawWkeLibrarySubmission: vi.fn(),
}));
vi.mock("@/lib/actions/class-homework", () => ({
  assignStudioActivityAsHomework: mocks.assign,
  assignHomeworkTemplate: vi.fn(),
}));
import { WkeLibraryBrowse } from "@/components/teacher/wke-library/WkeLibraryBrowse";
import { buildCollectionSeeds } from "./collection-seeds";
import { mapWkeLibrarySummary } from "./map-row";

const items = buildCollectionSeeds().map((item, index) =>
  mapWkeLibrarySummary({
    ...item,
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    status: "published",
    updated_at: "2026-12-04",
  }),
);
let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  mocks.fork.mockResolvedValue({
    activityId: "private-copy",
    title: items[0].title,
    editPath: "/teacher/activity-builder/quizzes?activity=private-copy",
  });
  mocks.published.mockResolvedValue(items);
  mocks.mine.mockResolvedValue([]);
  mocks.assign.mockResolvedValue({
    ok: true,
    homework: {
      classId: "class-one",
      status: "assigned",
      title: "Assigned practice",
    },
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(props = {}) {
  await act(async () =>
    root.render(
      createElement(WkeLibraryBrowse, {
        initialItems: items,
        classes: [{ id: "class-one", title: "Grade 4" }],
        ...props,
      }),
    ),
  );
}
function button(text: string) {
  const result = Array.from(container.querySelectorAll("button")).find(
    (node) => node.textContent?.trim() === text,
  );
  if (!result) throw new Error(`Missing button: ${text}`);
  return result;
}
async function click(text: string) {
  await act(async () => button(text).click());
}

describe("teacher library collection journey", () => {
  it("lets a beta teacher assign released pilot sets while retaining the recording-review label", async () => {
    await render({
      initialCollection: "colours",
      initialItems: items.map((item) => ({
        ...item,
        status: "pending",
        betaAvailable: true,
      })),
    });
    expect(container.textContent).toContain(
      "Beta activity · recordings under review",
    );
    expect(
      container.querySelector('a[href="/teacher/admin/wke-library"]'),
    ).toBeNull();
    await click("Assign");
    expect(mocks.fork).toHaveBeenCalledWith({ libraryItemId: items[0].id });
  });
  it("offers draft preview and review without assignment or private adaptation", async () => {
    await render({
      isAdmin: true,
      initialCollection: "colours",
      initialItems: items.map((item) => ({ ...item, status: "pending" })),
    });
    expect(
      container.querySelectorAll('a[href="/teacher/admin/wke-library"]').length,
    ).toBeGreaterThan(0);
    expect(
      Array.from(container.querySelectorAll("button")).some(
        (node) => node.textContent?.trim() === "Assign",
      ),
    ).toBe(false);
    expect(container.textContent).not.toContain("Adapt a private copy");
    expect(mocks.fork).not.toHaveBeenCalled();
  });
  it("shows real collection counts and filters to the four connected activities", async () => {
    await render();
    const topics = container.querySelector<HTMLSelectElement>('select[aria-label="Topic"]')!;
    expect(topics.options).toHaveLength(9);
    expect(topics.options[2].textContent).toContain("Ready for school (4)");
    expect(container.textContent).toContain("32 available activities");
    await act(async () => { topics.value = "school"; topics.dispatchEvent(new Event("change",{bubbles:true})); });
    expect(container.querySelectorAll("article")).toHaveLength(4);
    expect(container.textContent).toContain("4 matching activities");
    expect(mocks.fork).not.toHaveBeenCalled();
  });
  it("preview links do not fork; assigning uses the shared dialog and reuses a cancelled preparation", async () => {
    await render({ initialCollection: "colours" });
    expect(
      container
        .querySelector('a[aria-label="Preview Colours · Learn the words"]')
        ?.getAttribute("href"),
    ).toContain(items[0].id);
    expect(mocks.fork).not.toHaveBeenCalled();
    await click("Assign");
    expect(mocks.fork).toHaveBeenCalledWith({ libraryItemId: items[0].id });
    expect(mocks.push).not.toHaveBeenCalled();
    await click("Cancel");
    await click("Assign");
    expect(mocks.fork).toHaveBeenCalledTimes(1);
    await click("Assign now");
    expect(mocks.assign).toHaveBeenCalledWith(
      expect.objectContaining({
        activityId: "private-copy",
        classId: "class-one",
        status: "assigned",
      }),
    );
    expect(container.textContent).toContain("Assigned practice");
  });
  it("keeps the chosen activity through first-class setup without forking or exposing admin tools", async () => {
    await render({ classes: [], initialCollection: "colours" });
    expect(container.querySelector(`a[href="/teacher/classes/new?libraryItem=${items[0].id}"]`)?.textContent).toContain("Create class & assign");
    expect(mocks.fork).not.toHaveBeenCalled();
    expect(
      container.querySelector('a[href="/teacher/classes/new"]'),
    ).not.toBeNull();
    expect(container.querySelector('a[aria-label^="Preview"]')).not.toBeNull();
    expect(container.textContent).not.toContain("Catalog management");
  });
  it("shows a failed copy and never presents assignment success or navigates", async () => {
    mocks.fork.mockRejectedValue(new Error("Connection interrupted"));
    await render({ initialCollection: "colours" });
    await click("Assign");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "Connection interrupted",
    );
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });
  it("selects a resource without saving, then assigns precisely the selected item", async () => {
    await render({ initialCollection: "colours" });
    const select = container.querySelector<HTMLButtonElement>('button[id="resource-select-' + items[2].id + '"]')!;
    await act(async () => select.click());
    expect(select.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('[aria-label="Selected resource"]')?.textContent).toContain(items[2].title);
    expect(mocks.fork).not.toHaveBeenCalled();
    await click("Assign");
    expect(mocks.fork).toHaveBeenCalledWith({libraryItemId:items[2].id});
  });
  it("closes preview, keeps the gallery and links to every resource destination", async () => {
    await render({initialCollection:"colours"});
    await act(async()=>container.querySelector<HTMLButtonElement>('button[aria-label="Close selected resource"]')!.click());
    expect(container.querySelector('[aria-label="Selected resource"]')).toBeNull();
    expect(container.querySelectorAll("article")).toHaveLength(4);
    for (const route of ["/teacher/activities", "/teacher/classroom-activities", "/teacher/activity-builder/tracks", "/resources#teacher-lesson-plans", "/teacher/beta/create"]) {
      expect(container.querySelector('a[href="' + route + '"]')).not.toBeNull();
    }
  });
  it("adapts a private copy only when the teacher chooses to edit", async () => {
    await render({ initialCollection: "colours" });
    await click("Adapt a private copy");
    expect(mocks.push).toHaveBeenCalledWith(
      "/teacher/activity-builder/quizzes?activity=private-copy",
    );
  });
});
