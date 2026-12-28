import type { ClassRosterStudent } from "@/lib/data/teacher-classes";

export type ReviewStatus = "not_started" | "in_progress" | "submitted";
export type ReviewRow = {
  studentId: string;
  displayName: string;
  status: ReviewStatus;
  needsReview: boolean;
  score?: string;
  updatedAt?: string | null;
  submittedAt?: string | null;
  historical?: boolean;
};

/** Include real assigned learners with no work, and retain any previously stored work. */
export function mergeHomeworkReviewRoster(
  roster: readonly Pick<ClassRosterStudent, "studentId" | "displayName">[],
  targets: readonly string[] | null,
  rows: readonly ReviewRow[],
): ReviewRow[] {
  const assigned = new Set(roster.filter(student => targets === null || targets.includes(student.studentId)).map(student => student.studentId));
  const byId = new Map(rows.map(row => [row.studentId, row]));
  const result: ReviewRow[] = roster.filter(student => assigned.has(student.studentId)).map(student => {
    const row = byId.get(student.studentId);
    return row ? { ...row, displayName: student.displayName, historical: false } : { ...student, status: "not_started", needsReview: false, historical: false };
  });
  for (const row of rows) {
    if (!assigned.has(row.studentId) && row.status !== "not_started") result.push({ ...row, historical: true });
  }
  return result.sort((a, b) => Number(Boolean(a.historical)) - Number(Boolean(b.historical)) || a.displayName.localeCompare(b.displayName));
}

export function summarizeHomeworkReview(rows: readonly ReviewRow[]) {
  const assigned = rows.filter(row => !row.historical);
  return {
    assigned: assigned.length,
    submitted: assigned.filter(row => row.status === "submitted").length,
    notStarted: assigned.filter(row => row.status === "not_started").length,
    drafts: assigned.filter(row => row.status === "in_progress").length,
    needsReview: rows.filter(row => row.needsReview && row.status === "submitted").length,
  };
}

/** Unreviewed manual parts remain pending even if an overall comment was saved. */
export function hasPendingGrades(parts: readonly { id: string; maxScore: number }[], grades: Record<string, { score: number; maxScore: number }> = {}) {
  return parts.some(part => !Object.hasOwn(grades, part.id) || grades[part.id]?.maxScore !== part.maxScore);
}
