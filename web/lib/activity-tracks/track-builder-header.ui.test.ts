// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync } from "fs";
import path from "path";
import { TrackBuilderMoreMenu } from "@/components/teacher/activity-builder/TrackBuilderMoreMenu";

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
});

describe("TrackBuilderMoreMenu", () => {
  it("opens, runs an item, and closes on Escape and outside click", async () => {
    const onExport = vi.fn();
    await act(async () =>
      root.render(
        createElement(TrackBuilderMoreMenu, {
          items: [
            { id: "export", label: "Download track file", onSelect: onExport },
            { id: "open", label: "Open student view in new tab", onSelect: vi.fn(), disabled: true },
          ],
        }),
      ),
    );
    const trigger = container.querySelector("button[aria-haspopup=menu]") as HTMLButtonElement;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("[role=menu]")).toBeNull();

    await act(async () => trigger.click());
    expect(container.querySelector("[role=menu]")).not.toBeNull();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(container.querySelector("[role=menu]")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    await act(async () => trigger.click());
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(container.querySelector("[role=menu]")).toBeNull();

    await act(async () => trigger.click());
    const items = Array.from(container.querySelectorAll("[role=menuitem]")) as HTMLButtonElement[];
    expect(items[1]!.disabled).toBe(true);
    await act(async () => items[0]!.click());
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(container.querySelector("[role=menu]")).toBeNull();
  });
});

describe("Track Builder copy and legibility", () => {
  const source = readFileSync(
    path.resolve(__dirname, "../../components/teacher/activity-builder/LearningTrackCompilerWorkspace.tsx"),
    "utf8",
  );
  it("drops developer jargon from teacher-visible labels", () => {
    expect(source).not.toMatch(/"Learning Track Compiler"/);
    expect(source).not.toMatch(/Bridge \/ transition|Icon \/ portal|Demo fixture|Timeline MVP/);
    expect(source).not.toMatch(/>\s*Report\s*</);
    expect(source).toMatch(/Results/);
    expect(source).toMatch(/next step/);
  });
  it("uses no sub-12px text classes", () => {
    expect(source).not.toMatch(/text-\[(9|10|11)px\]/);
  });
  it("says My Activities in the More menu, never \"activity bank\"", () => {
    expect(source).toMatch(/Keep a reusable copy in My Activities\./);
    const menu = source.match(/<TrackBuilderMoreMenu[\s\S]*?\/>/)?.[0] ?? "";
    expect(menu).toMatch(/My Activities/);
    expect(menu).not.toMatch(/activity bank/i);
  });
  it("keeps Export / Publish / Open in tab inside the More menu and Assign as the only primary", () => {
    expect(source).toMatch(/<TrackBuilderMoreMenu/);
    expect(source).toMatch(/Assign to class|assignAction\.label/);
    expect(source).not.toMatch(/>\s*Open in tab\s*</);
    expect(source).not.toMatch(/"Publish to Bank"/);
  });
});
