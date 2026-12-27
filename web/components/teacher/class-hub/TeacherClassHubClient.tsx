"use client";
import { TeacherClassroomLink } from "@/components/teacher/TeacherClassroomLink";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TeacherOptionsMenu, TeacherPageHeader, TeacherSectionLinks } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { ArchiveClassButton } from "@/components/teacher/ArchiveClassButton";
import { RenameClassButton } from "@/components/teacher/class-hub/RenameClassButton";
import { ClassHubHistoryOverlay } from "@/components/teacher/class-hub/ClassHubHistoryOverlay";
import { ClassScheduleTab } from "@/components/teacher/class-hub/ClassScheduleTab";
import { ClassSettingsTab } from "@/components/teacher/class-hub/ClassSettingsTab";
import { ClassStreamTab } from "@/components/teacher/class-hub/ClassStreamTab";
import type { ClassVocabularyListSummary } from "@/components/teacher/class-hub/ClassVocabularyListsPanel";
import { CreateLessonTab } from "@/components/teacher/class-hub/CreateLessonTab";
import { StudentsHomeworkTab } from "@/components/teacher/class-hub/StudentsHomeworkTab";
import type { HomeworkTrackDraftOption } from "@/components/teacher/class-hub/ClassHomeworkPanel";
import { TeachTab } from "@/components/teacher/class-hub/TeachTab";
import { TeacherTrialDiscoveryCard } from "@/components/teacher/trial/TeacherTrialDiscoveryCard";
import type { TeacherTier } from "@/lib/auth/roles";
import type { StudentClassroomTabSettings } from "@/lib/classroom/classroom-tabs";
import type { ClassHomework, HomeworkCompletionSummary } from "@/lib/class-homework/types";
import type { ClassPost } from "@/lib/class-posts/types";
import type { ClassMeetingSlot } from "@/lib/class-schedule/types";
import type { TrialStudentDiscovery } from "@/lib/class-schedule/trial-types";
import type { ClassScheduleGroupingBoard } from "@/lib/class-schedule/preference-types";
import type {
  ClassLesson,
  LiveGameQuestionSetOption,
  StudioActivityOption,
} from "@/lib/class-lessons/types";
import type { LiveGameClassProjectOverview } from "@/lib/data/live-game-class-projects";
import type { ClassRosterStudent } from "@/lib/data/teacher-classes";
import type { TeacherWordPackSummary } from "@/lib/data/teacher-word-packs";
import type { TeacherClassStudentMasteryPreview } from "@/lib/mastery/teacher-mastery-summary";
import {
  classHubTabHref,
  classHubTabsForTier,
  parseClassHubTab,
  type ClassHubTab,
} from "@/lib/teacher/class-hub-tabs";
import type { TeacherSpaceItemSummary } from "@/lib/teacher-space/types";
import type { VirtualClassroomSessionHistoryItem } from "@/lib/virtual-classroom/session-history-types";
import type { WhiteboardRoundHistoryItem } from "@/lib/whiteboard/server/history";

const TAB_LABELS: Record<ClassHubTab, string> = {
  teach: "Teach",
  lesson: "Plan Lesson",
  stream: "Stream",
  schedule: "Schedule",
  students: "Students & Homework",
  settings: "Settings",
};

export type TeacherClassHubClientProps = {
  liveAction?: React.ReactNode;
  classId: string;
  title: string;
  joinCode: string;
  archived: boolean;
  teacherTier: TeacherTier;
  betaMode?: boolean;
  studentCount: number;
  pendingSentenceTotal: number;
  activeSession: {
    sessionId: string;
    joinCode: string;
    classLessonId?: string | null;
  } | null;
  roster: ClassRosterStudent[];
  masteryByStudentId: Record<string, TeacherClassStudentMasteryPreview>;
  pendingSentencesByStudentId: Record<string, number>;
  wordPacks: TeacherWordPackSummary[];
  liveGameProject: LiveGameClassProjectOverview;
  whiteboardHistory: WhiteboardRoundHistoryItem[];
  vcSessionHistory: VirtualClassroomSessionHistoryItem[];
  lessons: ClassLesson[];
  studioActivities: StudioActivityOption[];
  homeworkTrackDrafts: HomeworkTrackDraftOption[];
  vocabularyLists: ClassVocabularyListSummary[];
  liveGameSets: LiveGameQuestionSetOption[];
  homework: ClassHomework[];
  homeworkCompletions: HomeworkCompletionSummary[];
  classPosts: ClassPost[];
  meetingSlots: ClassMeetingSlot[];
  scheduleGroupingBoard: ClassScheduleGroupingBoard;
  packQuizzes: Array<{
    id: string;
    title: string;
    questionCount: number;
    packId: string | null;
  }>;
  packFlashcardSets: Array<{
    id: string;
    title: string;
    cardCount: number;
    packId: string | null;
  }>;
  spaceItems: TeacherSpaceItemSummary[];
  studentTabSettings: StudentClassroomTabSettings;
  classKind: "regular" | "trial";
  trialDiscovery: TrialStudentDiscovery | null;
};

export function TeacherClassHubClient({
  liveAction,
  classId,
  title,
  joinCode,
  archived,
  teacherTier,
  betaMode = false,
  studentCount,
  pendingSentenceTotal,
  activeSession,
  roster,
  masteryByStudentId,
  pendingSentencesByStudentId,
  wordPacks,
  liveGameProject,
  whiteboardHistory,
  vcSessionHistory,
  lessons,
  studioActivities,
  homeworkTrackDrafts,
  vocabularyLists,
  liveGameSets,
  homework,
  homeworkCompletions,
  classPosts,
  meetingSlots,
  scheduleGroupingBoard,
  packQuizzes,
  packFlashcardSets,
  spaceItems,
  studentTabSettings,
  classKind,
  trialDiscovery,
}: TeacherClassHubClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabs = classHubTabsForTier(teacherTier, betaMode);
  const isLight = teacherTier === "light";
  const activeTab = parseClassHubTab(searchParams.get("tab"), teacherTier, betaMode);
  const lessonId = searchParams.get("lessonId");

  const setTab = (tab: ClassHubTab) => {
    router.replace(classHubTabHref(classId, tab, teacherTier), { scroll: false });
  };
  const [historyOpen, setHistoryOpen] = useState(false);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);
  const [codeCopied, setCodeCopied] = useState(false);
  const copyResetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
    };
  }, []);

  const copyJoinLink = useCallback(async () => {
    const origin = window.location.origin;
    const link = `${origin}/join-class?code=${encodeURIComponent(joinCode)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCodeCopied(true);
      if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
      copyResetTimer.current = window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      // Fallback: leave badge as-is if clipboard is blocked.
    }
  }, [joinCode]);

  return (
    <div className="min-w-0 max-w-full space-y-5 overflow-x-hidden">
      <TeacherPageHeader title={title}
        eyebrow={<Link href="/teacher/classes">Classes /</Link>}
        description={<div className="flex flex-wrap items-center gap-3">
          <span>{studentCount} student{studentCount === 1 ? "" : "s"} · {classKind === "trial" ? "Trial" : "Regular"}{archived ? " · Archived" : ""}</span>
          {!isLight && pendingSentenceTotal > 0 ? <button type="button" className="text-amber-800 underline" onClick={() => setTab("students")}>{pendingSentenceTotal} sentence{pendingSentenceTotal === 1 ? "" : "s"} waiting for review</button> : null}
          {!isLight && activeSession ? <TeacherClassroomLink href={`/teacher/virtual-classroom/${activeSession.sessionId}`} className="font-semibold text-teal-800 underline">Classroom live</TeacherClassroomLink> : null}
        </div>}
        actions={<>
          {liveAction}
          {!isLight && !liveAction && !archived ? <Link href={classHubTabHref(classId, "teach", teacherTier)} className="inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 text-sm font-semibold text-white">{activeSession ? "Open live class" : "Go live"}</Link> : null}
          <button type="button" onClick={() => void copyJoinLink()} title="Copy join link"
            aria-label={codeCopied ? "Join link copied" : `Copy join link for class code ${joinCode}`}
            className="min-h-11 rounded-lg border border-teal-300 bg-teal-50 px-4 text-sm font-semibold text-teal-900">
            {codeCopied ? "Copied!" : "Copy class invitation"}
          </button>
          <TeacherOptionsMenu label="Class options">
              <p className="text-xs">Class code <span className="font-mono font-bold">{joinCode}</span></p>
              <RenameClassButton classId={classId} title={title} disabled={archived} />
              <button type="button" onClick={() => setHistoryOpen(true)} className="min-h-11 rounded border px-3 text-sm font-semibold">Class history</button>
              <ArchiveClassButton classId={classId} archived={archived} />
          </TeacherOptionsMenu>
        </>}
      />

      <ClassHubHistoryOverlay
        classId={classId}
        archived={archived}
        liveGameProject={liveGameProject}
        whiteboardHistory={whiteboardHistory}
        vcSessionHistory={vcSessionHistory}
        open={historyOpen}
        onClose={closeHistory}
      />

      {classKind === "trial" ? (
        <TeacherTrialDiscoveryCard key={classId} discovery={trialDiscovery} />
      ) : null}

      {tabs.length > 1 ? <TeacherSectionLinks label="Class sections" items={tabs.map(tab => ({
        id: tab, href: classHubTabHref(classId, tab, teacherTier), selected: activeTab === tab,
        label: betaMode ? tab === "students" ? "Students & Results" : tab === "lesson" ? "Activities" : "Class settings" : TAB_LABELS[tab],
      }))} /> : null}

      {activeTab === "teach" ? (
        <TeachTab
          classId={classId}
          archived={archived}
          activeSession={activeSession}
          readyLessons={lessons.filter((lesson) => lesson.status === "ready")}
        />
      ) : null}

      {activeTab === "lesson" ? (
        <CreateLessonTab
          classId={classId}
          archived={archived}
          lessons={lessons}
          studioActivities={studioActivities}
          liveGameSets={liveGameSets}
          vocabularyLists={vocabularyLists}
          initialLessonId={lessonId}
        />
      ) : null}

      {activeTab === "stream" ? (
        <ClassStreamTab
          classId={classId}
          archived={archived}
          classPosts={classPosts}
          homework={homework}
          spaceItems={spaceItems}
        />
      ) : null}

      {activeTab === "schedule" ? (
        <ClassScheduleTab
          classId={classId}
          archived={archived}
          roster={roster}
          meetingSlots={meetingSlots}
          scheduleGroupingBoard={scheduleGroupingBoard}
        />
      ) : null}

      {activeTab === "students" ? (
        <StudentsHomeworkTab
          classId={classId}
          archived={archived}
          teacherTier={teacherTier}
          roster={roster}
          masteryByStudentId={masteryByStudentId}
          pendingSentencesByStudentId={pendingSentencesByStudentId}
          pendingSentenceTotal={pendingSentenceTotal}
          wordPacks={wordPacks}
          homework={homework}
          homeworkCompletions={homeworkCompletions}
          packQuizzes={packQuizzes}
          packFlashcardSets={packFlashcardSets}
          studioActivities={studioActivities}
          homeworkTrackDrafts={homeworkTrackDrafts}
        />
      ) : null}

      {activeTab === "settings" ? (
        <ClassSettingsTab
          classId={classId}
          archived={archived}
          initialSettings={studentTabSettings}
        />
      ) : null}
    </div>
  );
}
