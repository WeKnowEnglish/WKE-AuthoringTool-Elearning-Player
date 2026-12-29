"use client";
import { ArrowLeft, BookOpen, CalendarDays, ChevronRight, ClipboardList, FileText, GraduationCap, Laptop, Link2, MoreHorizontal, UsersRound } from "lucide-react";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { useSearchParams } from "next/navigation";
import { backClassHub, backToClassList, claimClassListEntry, isOrdinaryNavigationClick, navigateClassHub } from "@/lib/teacher/class-hub-history";
import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import styles from "./ClassHub.module.css";
import "./class-hub-theme.css";
import { ArchiveClassButton } from "@/components/teacher/ArchiveClassButton";
import { RenameClassButton } from "@/components/teacher/class-hub/RenameClassButton";
import { ClassHubHistoryOverlay } from "@/components/teacher/class-hub/ClassHubHistoryOverlay";
import { ClassScheduleTab } from "@/components/teacher/class-hub/ClassScheduleTab";
import { ClassSettingsTab } from "@/components/teacher/class-hub/ClassSettingsTab";
import { ClassStreamTab } from "@/components/teacher/class-hub/ClassStreamTab";
import type { ClassVocabularyListSummary } from "@/components/teacher/class-hub/ClassVocabularyListsPanel";
import type { HomeworkTrackDraftOption } from "@/components/teacher/class-hub/ClassHomeworkPanel";
import { TeachTab } from "@/components/teacher/class-hub/TeachTab";
import { TeacherTrialDiscoveryCard } from "@/components/teacher/trial/TeacherTrialDiscoveryCard";
import type { TeacherTier } from "@/lib/auth/roles";
import type { StudentClassroomTabSettings } from "@/lib/classroom/classroom-tabs";
import type { ClassHomework, HomeworkCompletionSummary } from "@/lib/class-homework/types";
import type { ClassPost } from "@/lib/class-posts/types";
import type { ClassCoursePlanning } from "@/lib/class-lessons/course-planning";
import type { ClassMeetingSlot } from "@/lib/class-schedule/types";
import type { TrialStudentDiscovery } from "@/lib/class-schedule/trial-types";
import type { ClassScheduleGroupingBoard } from "@/lib/class-schedule/preference-types";
import type {
  ClassLesson,
  LiveGameQuestionSetOption,
  StudioActivityOption,
} from "@/lib/class-lessons/types";
import type { ClassRosterStudent } from "@/lib/data/teacher-classes";
import type { TeacherWordPackSummary } from "@/lib/data/teacher-word-packs";
import type { TeacherClassStudentMasteryPreview } from "@/lib/mastery/teacher-mastery-summary";
import {
  classHubTabHref,
  classHubTabsForTier,
  classHubOverview,
  parseClassStudentsView,
  parseClassHubTab,
  type ClassHubTab,
} from "@/lib/teacher/class-hub-tabs";
import type { TeacherSpaceItemSummary } from "@/lib/teacher-space/types";
import type { VirtualClassroomSessionHistoryItem } from "@/lib/virtual-classroom/session-history-types";
import type { WhiteboardRoundHistoryItem } from "@/lib/whiteboard/server/history";

// Overview does not mount these two editor-heavy panels. Load their code only
// when selected; direct subview URLs still render on the server. The existing
// visited/hidden policy below keeps each panel mounted after its first visit.
const CreateLessonTab = dynamic(
  () => import("@/components/teacher/class-hub/CreateLessonTab").then(mod => mod.CreateLessonTab),
  { loading: () => <TeacherPanel aria-busy="true"><p role="status" className="text-sm">Loading lessons…</p></TeacherPanel> },
);
const StudentsHomeworkTab = dynamic(
  () => import("@/components/teacher/class-hub/StudentsHomeworkTab").then(mod => mod.StudentsHomeworkTab),
  { loading: () => <TeacherPanel aria-busy="true"><p role="status" className="text-sm">Loading students and homework…</p></TeacherPanel> },
);

const TAB_LABELS: Record<ClassHubTab, string> = {
  teach: "Teach",
  lesson: "Lessons",
  stream: "Class updates",
  schedule: "Schedule",
  students: "Students",
  settings: "Student classroom settings",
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
  whiteboardHistory: WhiteboardRoundHistoryItem[];
  vcSessionHistory: VirtualClassroomSessionHistoryItem[];
  lessons: ClassLesson[];
  coursePlanning?: ClassCoursePlanning;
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
  whiteboardHistory,
  vcSessionHistory,
  lessons,
  coursePlanning,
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
  const searchParams = useSearchParams();
  const tabs = classHubTabsForTier(teacherTier, betaMode);
  const permissions = classHubOverview(teacherTier, betaMode);
  const isLight = teacherTier === "light";
  const activeTab = parseClassHubTab(searchParams.get("tab"), teacherTier, betaMode);
  const overview = activeTab === "overview" || activeTab === "teach";
  const lessonId = searchParams.get("lessonId");
  const studentsView = parseClassStudentsView(searchParams.get("view"));
  const classHref = classHubTabHref(classId, "overview");

  // Keep opened preparation panels mounted across in-class navigation.
  // In particular, moving from an unsaved homework draft to Roster is a
  // presentation change, not an editor reset. The live panel is not kept
  // polling while teachers work inside another subview.
  const [visited, setVisited] = useState<ClassHubTab[]>([]);
  if (!overview && !visited.includes(activeTab as ClassHubTab)) setVisited([...visited, activeTab as ClassHubTab]);
  const [rememberedLessonId, setRememberedLessonId] = useState<string | null>(activeTab === "lesson" ? lessonId : null);
  if (activeTab === "lesson" && rememberedLessonId !== lessonId) setRememberedLessonId(lessonId);
  const [rememberedStudentsView, setRememberedStudentsView] = useState(studentsView);
  if (activeTab === "students" && rememberedStudentsView !== studentsView) setRememberedStudentsView(studentsView);
  const mounted = (tab: ClassHubTab) => tabs.includes(tab) && (activeTab === tab || visited.includes(tab));
  const lessonHref = classHubTabHref(classId, "lesson");

  const [historyOpen, setHistoryOpen] = useState(false);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);
  const [codeCopied, setCodeCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copyResetTimer = useRef<number | null>(null);
  const optionsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    return () => {
      if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
    };
  }, []);
  useEffect(() => { claimClassListEntry(classId); }, [classId]);
  useEffect(() => {
    if (optionsRef.current) optionsRef.current.open = false;
    // These are real route transitions, not modal/setting changes. Reset the
    // owning workspace scroller rather than scrolling the browser's body.
    const owner = document.querySelector<HTMLElement>("[data-teacher-content]");
    const mobileOwner = document.querySelector<HTMLElement>("[data-teacher-workspace-scroll]");
    if (owner) owner.scrollTop = 0;
    if (mobileOwner) mobileOwner.scrollTop = 0;
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  }, [activeTab, lessonId, studentsView]);

  const copyJoinLink = useCallback(async () => {
    if (archived) return;
    const link = `${window.location.origin}/join-class?code=${encodeURIComponent(joinCode)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCodeCopied(true); setCopyError(null);
      if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
      copyResetTimer.current = window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      setCopyError(link); setCodeCopied(false);
    }
  }, [joinCode, archived]);

  const chooseStudentsView = (view: "roster" | "homework") => {
    if (activeTab === "students" && studentsView === view) return;
    navigateClassHub(classId, classHubTabHref(classId, "students", view));
  };
  const onHubLinkClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!isOrdinaryNavigationClick(event)) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || link.hasAttribute("data-class-hub-back") || link.hasAttribute("download") || link.hash || (link.target && link.target !== "_self")) return;
    // Intercept only same-class destinations. Other links (including the live
    // room, external materials, modified clicks) retain normal link semantics.
    if (navigateClassHub(classId, link.href)) event.preventDefault();
  };
  const fallback = activeTab === "lesson" && lessonId ? lessonHref : classHref;
  const onBack = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isOrdinaryNavigationClick(event)) return;
    if (overview) {
      // A direct class URL must not send a teacher back to an unrelated site.
      // Link replace gives a safe Classes fallback without a back-button loop.
      if (backToClassList(classId)) event.preventDefault();
      return;
    }
    event.preventDefault();
    backClassHub(classId, fallback);
  };

  return (
    <div className={styles.hub} data-class-hub onClickCapture={onHubLinkClick}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Link href={overview ? "/teacher/classes" : fallback} replace data-class-hub-back onClick={onBack} className={styles.backLink}>
            <ArrowLeft size={19} aria-hidden />{overview ? "Classes" : "Back"}
          </Link>
          <div className={styles.titleGroup}>
            <span className={styles.classIcon} aria-hidden><GraduationCap size={27} strokeWidth={2} /></span>
            <h1 className={styles.title}>{title}</h1>
          </div>
          <div className={styles.meta}>
            <span>{studentCount} student{studentCount === 1 ? "" : "s"}</span>
            {classKind === "trial" ? <span className={styles.badge}>Trial</span> : null}
            {archived ? <span className={styles.archiveBadge}>Archived</span> : null}
            {!archived && activeSession && (permissions.canTeach || permissions.betaLaunch) ? <span className={styles.liveBadge}>Room available</span> : null}
            {!isLight && pendingSentenceTotal > 0 ? <Link href={classHubTabHref(classId, "students", "roster")}
              className={styles.pending}>{pendingSentenceTotal} sentence{pendingSentenceTotal === 1 ? "" : "s"} waiting for review</Link> : null}
          </div>
        </div>
        <div className={styles.headerActions}>
          <button type="button" onClick={() => void copyJoinLink()} title={archived ? "Restore this class before inviting students" : "Copy class enrollment link"}
            disabled={archived} aria-label={codeCopied ? "Join link copied" : `Copy join link for class code ${joinCode}`}
            className={styles.invite}>
            <Link2 size={20} aria-hidden />{codeCopied ? "Copied!" : "Invite link"}
          </button>
          <details className={styles.options} ref={optionsRef}>
            <summary aria-label="Class options"><MoreHorizontal size={22} aria-hidden /> Options</summary>
            <div className={styles.optionsPanel}>
              <p className={`text-xs ${styles.muted}`}>Class enrollment code <span className="font-mono font-bold">{joinCode}</span></p>
              {permissions.settings ? <Link href={classHubTabHref(classId, "settings")} className={styles.optionsLink}>Student classroom settings</Link> : null}
              <RenameClassButton classId={classId} title={title} disabled={archived} />
              <button type="button" onClick={() => { if (optionsRef.current) optionsRef.current.open = false; setHistoryOpen(true); }} className={styles.optionsLink}>Class history</button>
              <ArchiveClassButton classId={classId} archived={archived} />
            </div>
          </details>
        </div>
        {copyError ? <div role="alert" className={styles.copyError}>
          <p>Clipboard access was blocked. Copy the enrollment link manually.</p>
          <input aria-label="Class enrollment link" readOnly value={copyError} onFocus={event => event.target.select()} className={`min-w-0 w-full rounded p-2 text-sm ${styles.input}`} />
        </div> : null}
        <span className="sr-only" role="status">{codeCopied ? "Class enrollment invitation copied" : ""}</span>
      </header>
      <ClassHubHistoryOverlay
        classId={classId} whiteboardHistory={whiteboardHistory}
        vcSessionHistory={vcSessionHistory} open={historyOpen} onClose={closeHistory}
      />

      {overview ? <>
        {archived ? <TeacherPanel className="!p-5">
          <h2 className={`text-xl font-bold ${styles.launchTitle}`}>Archived class</h2>
          <p className={`mt-1 text-sm ${styles.muted}`}>View past class work. Restore the class in Options when you are ready to teach or invite students again.</p>
        </TeacherPanel> : permissions.betaLaunch && liveAction ? <TeacherPanel className="!p-5 sm:!p-7">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:gap-5">
            <span className={`hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl sm:flex ${styles.launchIcon}`} aria-hidden><Laptop size={36} strokeWidth={2.1} /></span>
            <div className="min-w-0 flex-1 space-y-3">
              <h2 className={`text-2xl font-bold tracking-tight sm:text-3xl ${styles.launchTitle}`}>Ready to teach?</h2>
              <p className={`text-sm ${styles.muted}`}>Up to three enrolled students can join. Open or resume your class, then choose an activity together.</p>
              {liveAction}
            </div>
          </div>
        </TeacherPanel> : permissions.canTeach ? <TeachTab
          classId={classId} archived={archived} activeSession={activeSession}
          readyLessons={lessons.filter(lesson => lesson.status === "ready" && lesson.steps.length > 0)}
        /> : null}
        <div className={styles.groups}>
          <section aria-labelledby="plan-heading" className={styles.group}>
            <div className={styles.groupHeader}><FileText size={26} aria-hidden /><h2 id="plan-heading">Plan</h2></div>
            <div className={styles.tiles}>
              {permissions.lessons ? <Link href={lessonHref} className={styles.tile}><BookOpen size={28} aria-hidden /><span>{permissions.betaLaunch ? "Activities" : "Lessons"}</span></Link> : null}
              {permissions.schedule ? <Link href={classHubTabHref(classId, "schedule")} className={styles.tile}><CalendarDays size={28} aria-hidden /><span>Schedule</span></Link> : null}
            </div>
          </section>
          <section aria-labelledby="students-heading" className={styles.group}>
            <div className={styles.groupHeader}><UsersRound size={27} aria-hidden /><h2 id="students-heading">Students</h2>
              {permissions.updates ? <Link href={classHubTabHref(classId, "stream")} className={styles.updates}>Class updates <ChevronRight size={15} aria-hidden /></Link> : null}
            </div>
            <div className={styles.tiles}>
              {permissions.students ? <>
                <Link href={classHubTabHref(classId, "students", "roster")} className={styles.tile}><UsersRound size={28} aria-hidden /><span>Roster</span></Link>
                <Link href={classHubTabHref(classId, "students", "homework")} className={styles.tile}><ClipboardList size={28} aria-hidden /><span>Homework</span></Link>
              </> : null}
            </div>
          </section>
        </div>
        {classKind === "trial" ? <TeacherTrialDiscoveryCard key={classId} discovery={trialDiscovery} /> : null}
      </> : <div className={styles.subviewHeading}>
        <h2>{activeTab === "lesson" && permissions.betaLaunch ? "Activities" : activeTab === "students" && permissions.betaLaunch ? "Students & Results" : TAB_LABELS[activeTab]}</h2>
      </div>}

      {mounted("lesson") ? <div hidden={activeTab !== "lesson"}>
        <CreateLessonTab
          classId={classId} archived={archived} lessons={lessons} studioActivities={studioActivities} coursePlanning={coursePlanning}
          liveGameSets={liveGameSets} vocabularyLists={vocabularyLists} initialLessonId={activeTab === "lesson" ? lessonId : rememberedLessonId}
        />
      </div> : null}
      {mounted("stream") ? <div hidden={activeTab !== "stream"}>
        <ClassStreamTab classId={classId} archived={archived} classPosts={classPosts} homework={homework} spaceItems={spaceItems} />
      </div> : null}
      {mounted("schedule") ? <div hidden={activeTab !== "schedule"}>
        <ClassScheduleTab classId={classId} archived={archived} roster={roster} meetingSlots={meetingSlots} scheduleGroupingBoard={scheduleGroupingBoard} />
      </div> : null}
      {mounted("students") ? <div hidden={activeTab !== "students"}>
        <StudentsHomeworkTab
          classId={classId} archived={archived} teacherTier={teacherTier}
          view={activeTab === "students" ? studentsView : rememberedStudentsView} onViewChange={chooseStudentsView}
          roster={roster} masteryByStudentId={masteryByStudentId} pendingSentencesByStudentId={pendingSentencesByStudentId}
          pendingSentenceTotal={pendingSentenceTotal} wordPacks={wordPacks} homework={homework}
          homeworkCompletions={homeworkCompletions} packQuizzes={packQuizzes} packFlashcardSets={packFlashcardSets}
          studioActivities={studioActivities} homeworkTrackDrafts={homeworkTrackDrafts}
          inviteStudents={() => void copyJoinLink()}
        />
      </div> : null}
      {mounted("settings") ? <div hidden={activeTab !== "settings"}>
        <ClassSettingsTab classId={classId} archived={archived} initialSettings={studentTabSettings} />
      </div> : null}
    </div>
  );
}
