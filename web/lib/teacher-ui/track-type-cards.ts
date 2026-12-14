import type { ActivityTrackMode } from "@/lib/activity-tracks/types";

/**
 * Plain-language copy for the track-type cards on /teacher/activity-builder/tracks/new.
 * Written for teachers, describing what students experience — no internal jargon
 * ("Flyers-shaped", "Free nav", "frozen content", "Learning Track compiler").
 */
export type TrackTypeCardCopy = {
  mode: ActivityTrackMode;
  title: string;
  /** One short line: what students do. */
  studentExperience: string;
  /** Who / when it suits best. */
  bestFor: string;
};

export const TRACK_TYPE_CARDS: readonly TrackTypeCardCopy[] = [
  {
    mode: "practice",
    title: "Self-paced practice",
    studentExperience: "Students work through games and quizzes in order, at their own pace.",
    bestFor: "Best for classwork and review",
  },
  {
    mode: "graded",
    title: "Graded homework",
    studentExperience: "Students complete a set of tasks; most are marked for you, and you check the rest.",
    bestFor: "Best for homework you want to grade",
  },
  {
    mode: "assessment",
    title: "End-of-unit test",
    studentExperience:
      "Students take a Reading & Writing test (about 45 minutes), move between questions freely, and see results after they submit.",
    bestFor: "Best for checking progress (A2 level)",
  },
] as const;

export const NEW_TRACK_INTRO =
  "Choose what your students will do. You can add activities, preview exactly what students see, and assign it to a class when you're ready.";

export const ASSESSMENT_START_NOTE =
  "This test starts with 7 Reading & Writing parts (about 45 minutes). You can edit the questions and preview them. When you assign it to a class, the questions are locked so every student gets the same test.";

export const PICK_TRACK_TYPE_ERROR = "Choose Self-paced practice, Graded homework, or End-of-unit test first.";

export function trackTypeCard(mode: ActivityTrackMode): TrackTypeCardCopy {
  return TRACK_TYPE_CARDS.find((card) => card.mode === mode) ?? TRACK_TYPE_CARDS[0];
}

/** Internal terms that must never appear in teacher-facing track-type copy. */
export const TRACK_COPY_JARGON = [
  /flyers-shaped/i,
  /free nav/i,
  /frozen content/i,
  /learning track compiler/i,
  /fixture/i,
  /\bLTC\b/,
] as const;
