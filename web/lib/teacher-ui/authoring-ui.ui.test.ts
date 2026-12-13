// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
vi.mock("next/link", () => ({ default: ({ children, ...props }: Record<string, unknown>) => createElement("a", props, children as never) }));
// lucide-react resolves its own React copy in this workspace (pre-existing "useContext of null" in jsdom UI tests), so stub the icons.
vi.mock("lucide-react", () => {
  const icon = (name: string) => {
    function StubIcon(props: Record<string, unknown>) {
      return createElement("svg", { ...props, "data-icon": name });
    }
    return StubIcon;
  };
  return Object.fromEntries(["ArrowRight","BookOpen","Check","CircleCheck","Headphones","ImagePlus","Images","Info","Layers","Link2","ListChecks","PencilLine","Search","Shuffle","X"].map((name) => [name, icon(name)]));
});
import { useConfirmAction } from "@/components/teacher/ui/ConfirmActionModal";
import { useActionToast } from "@/components/teacher/ui/ActionToast";
import { AuthoringFlowStepper } from "@/components/teacher/activity-builder/AuthoringFlowStepper";
import { VocabWordPictureThumb } from "@/components/teacher/activity-builder/VocabWordPictureThumb";
import { VocabPictureProgress } from "@/components/teacher/activity-builder/VocabPictureProgress";
import {
  VocabCompileCreateButton,
  VocabCompileFormatCards,
} from "@/components/teacher/activity-builder/VocabCompileFormatCards";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
});
function button(text: string) {
  const found = Array.from(container.querySelectorAll("button")).find(
    (item) => item.textContent?.trim() === text || item.getAttribute("aria-label") === text,
  );
  if (!found) throw new Error("Button not found: " + text);
  return found;
}
async function click(text: string) {
  await act(async () => button(text).click());
}

describe("ConfirmActionModal via useConfirmAction", () => {
  function Harness({ onResult }: { onResult: (value: boolean) => void }) {
    const { confirm, dialog } = useConfirmAction();
    return createElement(
      "div",
      null,
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            void confirm({ title: "Delete “Hobbies”?", message: "This cannot be undone.", tone: "danger" }).then(onResult),
        },
        "Delete track",
      ),
      dialog,
    );
  }

  it("resolves true on confirm and false on cancel / Escape, focusing Cancel first", async () => {
    const results: boolean[] = [];
    await act(async () => root.render(createElement(Harness, { onResult: (v) => results.push(v) })));
    expect(container.querySelector("[role=alertdialog]")).toBeNull();

    await click("Delete track");
    const dialog = container.querySelector("[role=alertdialog]")!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("This cannot be undone.");
    expect(document.activeElement?.textContent).toBe("Cancel");
    await click("Delete");
    expect(results).toEqual([true]);
    expect(container.querySelector("[role=alertdialog]")).toBeNull();

    await click("Delete track");
    await click("Cancel");
    await click("Delete track");
    await act(async () => {
      container
        .querySelector("[role=alertdialog]")!
        .dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(results).toEqual([true, false, false]);
    expect(container.querySelector("[role=alertdialog]")).toBeNull();
  });
});

describe("useActionToast", () => {
  it("shows a status toast that auto-dismisses and can be closed", async () => {
    vi.useFakeTimers();
    function Harness() {
      const { showToast, viewport } = useActionToast();
      return createElement(
        "div",
        null,
        createElement("button", { type: "button", onClick: () => showToast("Word list saved") }, "Save"),
        viewport,
      );
    }
    await act(async () => root.render(createElement(Harness)));
    await click("Save");
    expect(container.querySelector("[role=status]")?.textContent).toContain("Word list saved");
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(container.querySelector("[role=status]")?.textContent).not.toContain("Word list saved");
    await click("Save");
    await click("Dismiss notification");
    expect(container.querySelector("[role=status]")?.textContent).not.toContain("Word list saved");
  });
});

describe("AuthoringFlowStepper", () => {
  it("links all 3 steps and marks the current one", async () => {
    await act(async () => root.render(createElement(AuthoringFlowStepper, { current: "pick_activities" })));
    const links = Array.from(container.querySelectorAll("a"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/teacher/activity-builder/vocabulary-lists?guided=1",
      "/teacher/activity-builder/quizzes?guided=1",
      "/teacher/activity-builder/tracks/new?guided=1",
    ]);
    expect(links.map((a) => a.getAttribute("data-state"))).toEqual(["upcoming", "current", "upcoming"]);
    expect(container.querySelectorAll("svg").length).toBe(0);
    expect(links[1].getAttribute("aria-current")).toBe("step");
    expect(container.textContent).toContain("Step 2 of 3");
  });
});

describe("vocabulary picture UI", () => {
  it("shows a thumbnail or a No picture placeholder", async () => {
    await act(async () =>
      root.render(
        createElement(
          "div",
          null,
          createElement(VocabWordPictureThumb, { word: "cat", imageUrl: "https://cdn.example/cat.webp" }),
          createElement(VocabWordPictureThumb, { word: "dog" }),
        ),
      ),
    );
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("Picture for cat");
    const missing = container.querySelector("[data-picture-status=missing]")!;
    expect(missing.getAttribute("aria-label")).toBe("No picture yet for dog");
    expect(missing.textContent).toContain("No picture");
  });

  it("summarises picture progress", async () => {
    await act(async () =>
      root.render(
        createElement(VocabPictureProgress, {
          entries: [
            { word: "cat", imageUrl: "/cat.webp" },
            { word: "dog" },
            { word: "bird", imageUrl: "/bird.webp" },
          ],
        }),
      ),
    );
    expect(container.textContent).toContain("2 of 3 words have pictures");
    expect(container.textContent).toContain("Still need a picture: dog");
    expect(container.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow")).toBe("2");
  });
});

describe("VocabCompileFormatCards", () => {
  it("toggles visual cards and updates the Create button count", async () => {
    function Harness() {
      const [selected, setSelected] = useState<string[]>(["multiple_choice"]);
      return createElement(
        "div",
        null,
        createElement(VocabCompileFormatCards<string>, {
          options: [
            { format: "multiple_choice", label: "Multiple choice" },
            { format: "flashcards", label: "Flashcards" },
            { format: "true_false", label: "True / false" },
          ],
          selected,
          onToggle: (format: string) =>
            setSelected((current) =>
              current.includes(format) ? current.filter((f) => f !== format) : [...current, format],
            ),
        }),
        createElement(VocabCompileCreateButton, { count: selected.length, onClick: () => undefined }),
      );
    }
    await act(async () => root.render(createElement(Harness)));
    const cards = Array.from(container.querySelectorAll("[role=checkbox]"));
    expect(cards.map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
    expect(container.textContent).toContain("Students flip picture cards");
    await act(async () => (cards[1] as HTMLButtonElement).click());
    await act(async () => (cards[2] as HTMLButtonElement).click());
    expect(button("Create 3 activities").disabled).toBe(false);
    await act(async () => (cards[0] as HTMLButtonElement).click());
    await act(async () => (cards[1] as HTMLButtonElement).click());
    await act(async () => (cards[2] as HTMLButtonElement).click());
    expect(button("Choose at least one activity").disabled).toBe(true);
  });
});
