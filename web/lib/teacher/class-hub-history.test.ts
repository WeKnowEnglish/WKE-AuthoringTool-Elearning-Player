// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { backClassHub, backToClassList, claimClassListEntry, isOrdinaryNavigationClick, navigateClassHub, noteClassListEntry } from "./class-hub-history";
import { classHubTabHref } from "./class-hub-tabs";

const id = "synthetic";
const hub = classHubTabHref(id, "overview");
const lessons = classHubTabHref(id, "lesson");
const roster = classHubTabHref(id, "students", "roster");
const homework = classHubTabHref(id, "students", "homework");
function href() { return location.pathname + location.search; }
function nextPop(action: () => void) {
  return new Promise<void>((resolve) => {
    window.addEventListener("popstate", () => resolve(), { once: true });
    action();
  });
}

beforeEach(() => { history.replaceState(null, "", hub); });

describe("class hub history", () => {
  it("makes app back and browser back/forward traverse the same real views", async () => {
    navigateClassHub(id, roster);
    navigateClassHub(id, homework);
    await nextPop(() => backClassHub(id, hub));
    expect(href()).toBe(roster);
    await nextPop(() => history.forward());
    expect(href()).toBe(homework);
    await nextPop(() => history.back());
    await nextPop(() => backClassHub(id, hub));
    expect(href()).toBe(hub);
  });
  it("does not add entries for the same view or touch another class", () => {
    navigateClassHub(id, roster);
    const length = history.length;
    expect(navigateClassHub(id, roster)).toBe(true);
    expect(navigateClassHub(id, "/teacher/classes/elsewhere?tab=students")).toBe(false);
    expect(navigateClassHub(id, "https://external.invalid/teacher/classes/synthetic")).toBe(false);
    expect(history.length).toBe(length);
    expect(href()).toBe(roster);
  });
  it("replaces a direct link with its safe parent, without back navigation or a duplicate entry", () => {
    history.replaceState(null, "", `${lessons}&lessonId=one&utm_source=qa`);
    const length = history.length;
    backClassHub(id, lessons, true);
    expect(new URLSearchParams(location.search).get("lessonId")).toBeNull();
    expect(new URLSearchParams(location.search).get("utm_source")).toBe("qa");
    expect(new URLSearchParams(location.search).get("tab")).toBe("lesson");
    expect(history.length).toBe(length);
    expect(backToClassList(id)).toBe(false);
  });
  it("remembers a safe classes-list link through the Next route transition and resets on direct navigation", async () => {
    history.replaceState(null, "", "/teacher/classes");
    noteClassListEntry(id);
    history.pushState(null, "", hub); // Next link navigated
    claimClassListEntry(id);
    await nextPop(() => { expect(backToClassList(id)).toBe(true); });
    expect(href()).toBe("/teacher/classes");
    await nextPop(() => history.forward());
    expect(href()).toBe(hub);
    await nextPop(() => { expect(backToClassList(id)).toBe(true); });
    history.pushState(null, "", hub);
    claimClassListEntry(id);
    expect(backToClassList(id)).toBe(false);
  });
  it("returns from a class subview to its actual workspace parent", async () => {
    history.replaceState(null, "", "/teacher/plan");
    noteClassListEntry(id, lessons);
    history.pushState(null, "", lessons);
    claimClassListEntry(id);
    await nextPop(() => backClassHub(id, hub));
    expect(href()).toBe("/teacher/plan");
  });
  it("preserves previous entry after replacing an editor with its duplicate", async () => {
    navigateClassHub(id, lessons);
    navigateClassHub(id, `${lessons}&lessonId=one`);
    const length = history.length;
    navigateClassHub(id, `${lessons}&lessonId=two`, true);
    expect(history.length).toBe(length);
    await nextPop(() => backClassHub(id, lessons, true));
    expect(href()).toBe(lessons);
  });
  it("does not consume modified clicks", () => {
    const event = { defaultPrevented: false, button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
    expect(isOrdinaryNavigationClick(event)).toBe(true);
    for (const extra of [{ button: 1 }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { defaultPrevented: true }]) expect(isOrdinaryNavigationClick({ ...event, ...extra })).toBe(false);
  });
});
