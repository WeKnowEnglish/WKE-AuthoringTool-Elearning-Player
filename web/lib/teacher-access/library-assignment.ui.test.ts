// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
const assign = vi.hoisted(() => vi.fn());
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) =>
    createElement("a", props, children as never),
}));
vi.mock("@/lib/actions/class-homework", () => ({
  assignStudioActivityAsHomework: assign,
}));
import { AssignStudioActivityHomeworkOverlay } from "@/components/teacher/AssignStudioActivityHomeworkOverlay";
let container: HTMLDivElement;
let root: Root;
const props = {
  open: true,
  onClose: vi.fn(),
  activityId: "activity",
  activityTitle: "Colours",
  format: "multiple_choice" as const,
  classes: [
    { id: "first", title: "Older class" },
    { id: "new", title: "New class" },
  ],
  initialClassId: "new",
};
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  vi.clearAllMocks();
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
async function render(initialClassId = "new") {
  await act(async () =>
    root.render(
      createElement(AssignStudioActivityHomeworkOverlay, {
        ...props,
        initialClassId,
      }),
    ),
  );
}
async function submit() {
  await act(async () =>
    Array.from(container.querySelectorAll("button"))
      .find((b) => b.textContent === "Assign now")!
      .click(),
  );
}
describe("assignment after class setup", () => {
  it("preselects the new owned class but waits for the teacher to assign", async () => {
    await render();
    expect(container.querySelector("select")!.value).toBe("new");
    expect(assign).not.toHaveBeenCalled();
    assign.mockResolvedValue({
      ok: true,
      homework: { classId: "new", status: "assigned", title: "Colours" },
    });
    await submit();
    expect(assign).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: "new",
        activityId: "activity",
        status: "assigned",
      }),
    );
    expect(container.textContent).toContain("Assigned: Colours");
    expect(
      container.querySelector('a[href="/teacher/classes/new"]'),
    ).not.toBeNull();
  });
  it("does not select a class outside the teacher's options", async () => {
    await render("not-owned");
    expect(container.querySelector("select")!.value).toBe("first");
  });
  it("handles network uncertainty without showing false assignment success", async () => {
    await render();
    assign.mockRejectedValue(new Error("Network failed"));
    await submit();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "Check your class before trying again",
    );
    expect(container.textContent).not.toContain("Assigned: Colours");
    expect(
      Array.from(container.querySelectorAll("button")).find(
        (b) => b.textContent === "Assign now",
      )!.disabled,
    ).toBe(false);
  });
  it("keeps keyboard focus inside the assignment dialog", async () => {
    await render();
    const buttons = container.querySelectorAll("button");
    const last = buttons[buttons.length - 1];
    last.focus();
    await act(async () =>
      last.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Tab",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(document.activeElement).toBe(buttons[0]);
  });
  it("retries an uncertain assignment with the same key and locks duplicate clicks", async () => {
    await render();
    let resolve!: (value: unknown) => void;
    assign.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
    const button = Array.from(container.querySelectorAll("button")).find(b => b.textContent === "Assign now")!;
    await act(async () => { button.click(); button.click(); });
    expect(assign).toHaveBeenCalledTimes(1);
    const key = assign.mock.calls[0][0].creationKey;
    expect(key).toMatch(/^[\da-f-]{36}$/);
    await act(async () => resolve({ ok: false, error: "Uncertain receipt" }));
    assign.mockResolvedValue({ ok: true, homework: { classId: "new", status: "assigned", title: "Colours" } });
    await submit();
    expect(assign.mock.calls[1][0].creationKey).toBe(key);
    expect(container.textContent).toContain("Assigned: Colours");
  });
});
