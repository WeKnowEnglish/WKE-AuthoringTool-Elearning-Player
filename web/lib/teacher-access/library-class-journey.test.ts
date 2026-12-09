import { describe, expect, it } from "vitest";
import {
  classCreatedDestination,
  libraryJourneyItem,
  newClassForLibraryHref,
} from "./library-class-journey";
const item = "af3c563a-d9b6-44ca-9bad-e5324c47b55e";
const classId = "3111013f-77e4-41c9-a09c-0440403f5505";
describe("library to first class journey", () => {
  it("returns to the exact activity with the newly created class selected", () => {
    expect(newClassForLibraryHref(item)).toBe(
      `/teacher/classes/new?libraryItem=${item}`,
    );
    expect(classCreatedDestination(item, classId)).toBe(
      `/teacher/activity-builder/library/${item}?class=${classId}`,
    );
  });
  it.each([
    null,
    "",
    "https://outside.example",
    "//outside.example",
    `${item}?next=evil`,
    [item],
  ])("never accepts a redirect instead of an activity ID: %s", (value) => {
    expect(libraryJourneyItem(value)).toBeNull();
    expect(classCreatedDestination(value, classId)).toBe(
      "/teacher/classes?notice=class_created",
    );
  });
  it("preserves ordinary class creation", () => {
    expect(classCreatedDestination(undefined, classId)).toBe(
      "/teacher/classes?notice=class_created",
    );
  });
  it("carries only the known lesson-plan context, never an external return path", () => {
    expect(newClassForLibraryHref(item, "first-lesson")).toContain(
      "&from=first-lesson",
    );
    expect(classCreatedDestination(item, classId, "first-lesson")).toContain(
      "&from=first-lesson",
    );
    expect(
      classCreatedDestination(item, classId, "https://outside.example"),
    ).toBe(`/teacher/activity-builder/library/${item}?class=${classId}`);
  });
});
