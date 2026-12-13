import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) =>
    createElement("a", props, children as never),
}));
import { BetaTeachingDesk } from "@/components/teacher/beta/BetaTeachingDesk";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";
const classRow = {
  id: "owned",
  title: "Grade 4",
  join_code: "ABC123",
  archived_at: null,
  enrollmentCount: 0,
} as TeacherClassSummary;
const render = (props: Partial<Parameters<typeof BetaTeachingDesk>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(BetaTeachingDesk, {
      classes: [],
      homework: [],
      hasAssignedWork: false,
      workFailed: false,
      ...props,
    }),
  );
describe("Beta teaching desk", () => {
  it("gives a new teacher practical next steps and an actual library destination", () => {
    const html = render();
    expect(html).toContain("Next: set up your class");
    expect(html).toContain("/teacher/classes/new");
    expect(html).toContain("/teacher/activity-builder/library");
    expect(html).not.toContain("ABC123");
  });
  it("shows real class context and separates drafts from completed responses", () => {
    const html = render({
      classes: [classRow],
      hasAssignedWork: true,
      homework: [
        {
          id: "work",
          classId: "owned",
          title: "Colours",
          status: "assigned",
          responses: 2,
        },
        {
          id: "draft",
          classId: "owned",
          title: "Animals",
          status: "draft",
          responses: 0,
        },
      ],
    });
    expect(html).toContain("ABC123");
    expect(html).toContain("2 completions");
    expect(html).toContain("Draft — not assigned");
    expect(html).toContain("Invite students");
    expect(html).not.toContain("mastery");
  });
  it("does not show an empty-work success message when loading fails", () => {
    const html = render({
      classes: [classRow],
      hasAssignedWork: null,
      workFailed: true,
    });
    expect(html).toContain("Recent assignments could not be loaded");
    expect(html).toContain("Status unavailable");
    expect(html).not.toContain("Find your first activity");
  });
  it("removes introductory steps for an established teacher and excludes archived classes", () => {
    const html = render({
      classes: [
        { ...classRow, enrollmentCount: 3 },
        {
          ...classRow,
          id: "old",
          title: "Archived class",
          archived_at: "2026-12-01",
        },
      ],
      hasAssignedWork: true,
    });
    expect(html).not.toContain("First lesson setup");
    expect(html).not.toContain("Archived class");
    expect(html).toContain("Students &amp; results");
  });
});
