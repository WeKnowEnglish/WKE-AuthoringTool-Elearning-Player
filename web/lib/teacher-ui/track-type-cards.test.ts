import { describe, expect, it } from "vitest";
import {
  ASSESSMENT_START_NOTE,
  NEW_TRACK_INTRO,
  PICK_TRACK_TYPE_ERROR,
  TRACK_COPY_JARGON,
  TRACK_TYPE_CARDS,
  trackTypeCard,
} from "@/lib/teacher-ui/track-type-cards";

describe("track type cards", () => {
  it("offers the three track types in plain teacher-friendly language", () => {
    expect(TRACK_TYPE_CARDS.map((c) => [c.mode, c.title])).toEqual([
      ["practice", "Self-paced practice"],
      ["graded", "Graded homework"],
      ["assessment", "End-of-unit test"],
    ]);
    for (const card of TRACK_TYPE_CARDS) {
      expect(card.studentExperience.startsWith("Students ")).toBe(true);
      expect(card.studentExperience.length).toBeLessThanOrEqual(140);
    }
  });

  // Regression: the beta walkthrough found "Flyers-shaped", "Free nav", "frozen content"
  // and "Learning Track compiler" on the new-track screen.
  it("contains none of the internal jargon", () => {
    const allCopy = [
      NEW_TRACK_INTRO,
      ASSESSMENT_START_NOTE,
      PICK_TRACK_TYPE_ERROR,
      ...TRACK_TYPE_CARDS.flatMap((c) => [c.title, c.studentExperience, c.bestFor]),
    ].join(" ");
    for (const term of TRACK_COPY_JARGON) {
      expect(allCopy).not.toMatch(term);
    }
  });

  it("looks up a card by mode", () => {
    expect(trackTypeCard("graded").title).toBe("Graded homework");
  });
});
