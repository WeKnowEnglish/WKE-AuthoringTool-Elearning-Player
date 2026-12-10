import type { WkeLibraryItemSummary } from "@/lib/wke-library/types";
import { isWkeLibraryItemAvailable } from "@/lib/wke-library/availability";

export const FIRST_LESSON_PATH = "/teacher/beta/first-lesson";

/** Recommend only available, matching activities; catalog metadata alone is not a release flag. */
export function selectFirstLessonActivities(items: WkeLibraryItemSummary[]) {
  const routines = items.filter(
    (item) =>
      item.catalog?.collectionId === "routines" &&
      isWkeLibraryItemAvailable(item),
  );
  const find = (stage: string, format: string) =>
    routines.find(
      (item) => item.catalog?.stage === stage && item.format === format,
    );
  return {
    learn: find("learn", "flashcards"),
    check: find("recognize", "multiple_choice"),
    extend: find("apply", "fill_blanks"),
    audioUnderReview: routines.some((item) => item.status !== "published"),
  };
}
