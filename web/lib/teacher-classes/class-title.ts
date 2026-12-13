/** Matches teacher_classes_title_len (char_length(trim(title)) between 1 and 120). */
export const CLASS_TITLE_MAX_LENGTH = 120;

export type ClassTitleResult =
  | { ok: true; title: string }
  | { ok: false; error: string };

export function normalizeClassTitle(raw: unknown): ClassTitleResult {
  const title = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (!title) return { ok: false, error: "Enter a class name." };
  if (title.length > CLASS_TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Class names can be up to ${CLASS_TITLE_MAX_LENGTH} characters.`,
    };
  }
  return { ok: true, title };
}

/** Copy for the warning shown before homework goes to a class with no students. */
export function emptyClassHomeworkWarning(studentCount: number): string | null {
  if (studentCount > 0) return null;
  return "This class has no students yet. Homework you assign now won't reach anyone until students join with the class code.";
}
