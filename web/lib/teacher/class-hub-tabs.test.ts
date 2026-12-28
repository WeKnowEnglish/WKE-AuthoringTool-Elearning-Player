import { describe, expect, it } from "vitest";
import { classHubTabHref, classHubTabsForTier, defaultClassHubTab, parseClassHubTab, parseClassStudentsView, classHubOverview } from "@/lib/teacher/class-hub-tabs";

describe("class-hub routing and overview entitlements", () => {
  it.each(["plus", "light"] as const)("uses the overview for missing or unknown tabs in %s", tier => {
    for (const value of [undefined, null, "nope"]) expect(parseClassHubTab(value, tier)).toBe("overview");
    expect(defaultClassHubTab()).toBe("overview");
  });
  it("keeps explicit old routes and refuses unauthorized destinations", () => {
    for (const tab of classHubTabsForTier("plus")) expect(parseClassHubTab(tab, "plus")).toBe(tab);
    for (const tab of classHubTabsForTier("light")) expect(parseClassHubTab(tab, "light")).toBe(tab);
    expect(parseClassHubTab("teach", "light")).toBe("overview");
    expect(parseClassHubTab("schedule", "light", true)).toBe("overview");
    expect(parseClassHubTab("stream", "light", true)).toBe("overview");
    for (const tab of classHubTabsForTier("light", true)) expect(parseClassHubTab(tab, "light", true)).toBe(tab);
  });
  it("omits only the overview query and gives roster and homework distinct deep links", () => {
    expect(classHubTabHref("abc", "overview")).toBe("/teacher/classes/abc");
    for (const tab of classHubTabsForTier("plus")) expect(classHubTabHref("abc", tab)).toBe(`/teacher/classes/abc?tab=${tab}`);
    expect(classHubTabHref("abc", "students", "roster")).toBe("/teacher/classes/abc?tab=students&view=roster");
    expect(classHubTabHref("abc", "students", "homework")).toBe("/teacher/classes/abc?tab=students&view=homework");
    expect(parseClassStudentsView("homework")).toBe("homework");
    expect(parseClassStudentsView("unknown")).toBe("roster");
    expect(parseClassStudentsView(null)).toBe("roster");
  });
  it("builds launch, cards, updates and settings only from each tier's existing inventory", () => {
    expect(classHubOverview("plus")).toEqual({ canTeach: true, betaLaunch: false, lessons: true, schedule: true, students: true, updates: true, settings: true });
    expect(classHubOverview("light")).toEqual({ canTeach: false, betaLaunch: false, lessons: true, schedule: true, students: true, updates: true, settings: true });
    expect(classHubOverview("light", true)).toEqual({ canTeach: false, betaLaunch: true, lessons: true, schedule: false, students: true, updates: false, settings: true });
  });
});
