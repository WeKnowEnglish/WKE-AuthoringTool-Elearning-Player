"use client";


import { TeacherViewSwitch } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { ClassRosterTable } from "@/components/teacher/ClassRosterTable";
import {
  ClassHomeworkPanel,
  type HomeworkTrackDraftOption,
} from "@/components/teacher/class-hub/ClassHomeworkPanel";
import type { TeacherTier } from "@/lib/auth/roles";
import type { ClassHomework, HomeworkCompletionSummary } from "@/lib/class-homework/types";
import type { StudioActivityOption } from "@/lib/class-lessons/types";
import type { ClassRosterStudent } from "@/lib/data/teacher-classes";
import type { TeacherWordPackSummary } from "@/lib/data/teacher-word-packs";
import type { TeacherClassStudentMasteryPreview } from "@/lib/mastery/teacher-mastery-summary";

type QuizOption = {
  id: string;
  title: string;
  questionCount: number;
  packId: string | null;
};

type FlashcardSetOption = {
  id: string;
  title: string;
  cardCount: number;
  packId: string | null;
};

type Props = {
  classId: string;
  archived: boolean;
  view: "roster" | "homework";
  onViewChange: (view: "roster" | "homework") => void;
  inviteStudents?: () => void;
  teacherTier: TeacherTier;
  roster: ClassRosterStudent[];
  masteryByStudentId: Record<string, TeacherClassStudentMasteryPreview>;
  pendingSentencesByStudentId: Record<string, number>;
  pendingSentenceTotal: number;
  wordPacks: TeacherWordPackSummary[];
  homework: ClassHomework[];
  packQuizzes: QuizOption[];
  packFlashcardSets: FlashcardSetOption[];
  studioActivities: StudioActivityOption[];
  homeworkTrackDrafts: HomeworkTrackDraftOption[];
  homeworkCompletions: HomeworkCompletionSummary[];
};

export function StudentsHomeworkTab({
  classId,
  archived,
  teacherTier,
  view,
  onViewChange,
  inviteStudents,
  roster,
  masteryByStudentId,
  pendingSentencesByStudentId,
  pendingSentenceTotal,
  wordPacks,
  homework,
  packQuizzes,
  packFlashcardSets,
  studioActivities,
  homeworkTrackDrafts,
  homeworkCompletions,
}: Props) {
  const isLight = teacherTier === "light";
  const chooseView = onViewChange;

  return (
    <div className="space-y-4">
      <TeacherViewSwitch label="Students and homework" items={[
        { id: "roster", label: "Roster", selected: view === "roster", onSelect: () => chooseView("roster") },
        { id: "homework", label: "Homework", selected: view === "homework", onSelect: () => chooseView("homework") },
      ]} />
      <section aria-label="Class roster" hidden={view !== "roster"} className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold text-neutral-900">Roster</h3><span className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-700">{roster.length} student{roster.length === 1 ? "" : "s"}</span></div>
          {!isLight && pendingSentenceTotal > 0 ? (
            <p className="text-sm font-medium text-amber-800">
              {pendingSentenceTotal} sentence{pendingSentenceTotal === 1 ? "" : "s"} waiting for
              review
            </p>
          ) : null}
        </div>
        {!archived && roster.length === 0 && inviteStudents ? <button type="button" onClick={inviteStudents} className="min-h-11 rounded-lg border border-teal-300 bg-teal-50 px-3 text-sm font-semibold text-teal-900">Copy class invitation</button> : null}
        <ClassRosterTable
          classId={classId}
          archived={archived}
          students={roster}
          masteryByStudentId={masteryByStudentId}
          pendingSentencesByStudentId={isLight ? {} : pendingSentencesByStudentId}
        />
      </section>

      <div hidden={view !== "homework"} aria-label="Class homework">
      <ClassHomeworkPanel
        classId={classId}
        archived={archived}
        teacherTier={teacherTier}
        homework={homework}
        wordPacks={wordPacks}
        packQuizzes={packQuizzes}
        packFlashcardSets={packFlashcardSets}
        studioActivities={studioActivities}
        homeworkTrackDrafts={homeworkTrackDrafts}
        rosterSize={roster.length}
        rosterNames={roster.map((student) => ({
          studentId: student.studentId,
          displayName: student.displayName || student.username,
        }))}
        completions={homeworkCompletions}
      />
      </div>
    </div>
  );
}
