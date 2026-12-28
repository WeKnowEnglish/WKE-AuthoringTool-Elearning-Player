"use client";

import { legacyWritingEvidenceNotice } from "@/lib/teacher/legacy-writing-evidence";
import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, ClipboardList, Link2, Plus, UsersRound } from "lucide-react";
import styles from "./ClassHomeworkPanel.module.css";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  createClassHomework,
  deleteClassHomework,
  saveClassHomework,
} from "@/lib/actions/class-homework";
import type { ClassHomeworkSourceInput } from "@/lib/actions/class-homework";
import {
  assignableStudioHomeworkFormatLabel,
  isAssignableStudioHomeworkFormat,
} from "@/lib/class-homework/assignable-studio-formats";
import type { StudioActivityOption } from "@/lib/class-lessons/types";
import {
  getHomeworkTemplateDefinition,
  HOMEWORK_TEMPLATE_IDS,
  type HomeworkTemplateId,
} from "@/lib/homework-templates/registry";
import {
  formatHomeworkListSubtitle,
  packFlashcardsEmptyDropdownCopy,
  packQuizEmptyDropdownCopy,
  resolvePackTitleForFlashcardSet,
  resolvePackTitleForQuiz,
} from "@/lib/class-homework/display";
import { sourceLabelForAssignableKind } from "@/lib/assignable-activities/map";
import type { TeacherTier } from "@/lib/auth/roles";
import type { ClassHomework, ClassHomeworkPayload, HomeworkCompletionSummary } from "@/lib/class-homework/types";
import { parseGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import type { TeacherWordPackSummary } from "@/lib/data/teacher-word-packs";
import {
  assessmentProgress,
  PRIMARY_A2_ASSESSMENT_ID,
  PRIMARY_A2_ASSESSMENT_PILOT,
} from "@/lib/assessment";
import { recordHomeworkJourneyEvent } from "@/lib/homework-journey/diagnostics";
import { ConfirmDialog } from "@/components/teacher/ConfirmDialog";
import { emptyClassHomeworkWarning } from "@/lib/teacher-classes/class-title";

const ACTIVITY_LABEL = sourceLabelForAssignableKind("pack_mc_quiz");
const FLASHCARDS_LABEL = sourceLabelForAssignableKind("pack_flashcards");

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

type RosterName = {
  studentId: string;
  displayName: string;
};

export type HomeworkTrackDraftOption = {
  id: string;
  title: string;
  mode: "practice" | "graded" | "assessment";
  level: "primary" | "secondary" | "either";
};

const ACTIVITY_BANK_PAYLOAD_TYPES = new Set<ClassHomeworkPayload["type"]>([
  "studio_activity",
  "picture_cloze",
  "verb_table",
  "sentence_columns",
  "word_annotation",
  "picture_writing",
  "question_writing",
  "definition_match",
  "cloze_choice",
  "cloze_open",
  "read_and_answer",
  "picture_story",
]);

type HomeworkEditorType =
  | "studio_activity"
  | "activity_track"
  | "pack_quiz"
  | "pack_flashcards"
  | "word_pack_practice"
  | "external_note"
  | "writing_prompt"
  | "homework_template"
  | "primary_a2_assessment"
  | "frozen_activity";

function activityBankIdForPayload(payload: ClassHomeworkPayload): string {
  return ACTIVITY_BANK_PAYLOAD_TYPES.has(payload.type) &&
    "activityId" in payload &&
    typeof payload.activityId === "string"
    ? payload.activityId
    : "";
}

function editorTypeForPayload(payload: ClassHomeworkPayload): HomeworkEditorType {
  if (ACTIVITY_BANK_PAYLOAD_TYPES.has(payload.type)) return "studio_activity";
  if (payload.type === "graded_track") return "frozen_activity";
  return payload.type as HomeworkEditorType;
}

type Props = {
  classId: string;
  archived: boolean;
  teacherTier?: TeacherTier;
  homework: ClassHomework[];
  wordPacks: TeacherWordPackSummary[];
  packQuizzes: QuizOption[];
  packFlashcardSets: FlashcardSetOption[];
  studioActivities: StudioActivityOption[];
  homeworkTrackDrafts: HomeworkTrackDraftOption[];
  rosterSize: number;
  rosterNames: RosterName[];
  completions: HomeworkCompletionSummary[];
};

function formatDue(value: string | null) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ClassHomeworkPanel({
  classId,
  archived,
  teacherTier = "plus",
  homework: initialHomework,
  wordPacks,
  packQuizzes,
  packFlashcardSets,
  studioActivities,
  homeworkTrackDrafts,
  rosterSize,
  rosterNames,
  completions,
}: Props) {
  const [items, setItems] = useState(initialHomework);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const creating = useRef(false);
  const creation = useRef<{ classId: string; key: string } | null>(null);

  useEffect(() => {
    setItems(initialHomework);
  }, [initialHomework]);

  const editing = useMemo(
    () => items.find((item) => item.id === editingId) ?? null,
    [editingId, items],
  );

  const packTitleById = useMemo(
    () => new Map(wordPacks.map((pack) => [pack.id, pack.title])),
    [wordPacks],
  );

  const nameByStudentId = useMemo(
    () => new Map(rosterNames.map((row) => [row.studentId, row.displayName])),
    [rosterNames],
  );

  const completionsByHomework = useMemo(() => {
    const map = new Map<string, HomeworkCompletionSummary[]>();
    for (const row of completions) {
      const list = map.get(row.homeworkId) ?? [];
      list.push(row);
      map.set(row.homeworkId, list);
    }
    return map;
  }, [completions]);

  const create = () => {
    if (creating.current) return;
    creating.current = true;
    if (creation.current?.classId !== classId) creation.current = { classId, key: crypto.randomUUID() };
    const creationKey = creation.current.key;
    setError(null);
    startTransition(async () => {
      try {
        const result = await createClassHomework({ classId, title: "New homework", creationKey });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setItems((current) => [result.homework, ...current]);
        setEditingId(result.homework.id);
        creation.current = null;
      } catch {
        setError("Could not confirm the draft. Try again to recover the same assignment.");
      } finally { creating.current = false; }
    });
  };

  const copyStudentLink = async (homeworkId: string) => {
    const url = `${window.location.origin}/homework/${encodeURIComponent(homeworkId)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopiedId(homeworkId);
    window.setTimeout(() => setCopiedId((current) => current === homeworkId ? null : current), 2000);
  };

  if (editing) {
    return (
      <HomeworkEditor
        classId={classId}
        homework={editing}
        archived={archived}
        teacherTier={teacherTier}
        wordPacks={wordPacks}
        packQuizzes={packQuizzes}
        packFlashcardSets={packFlashcardSets}
        studioActivities={studioActivities}
        homeworkTrackDrafts={homeworkTrackDrafts}
        finishers={completionsByHomework.get(editing.id) ?? []}
        nameByStudentId={nameByStudentId}
        busy={isPending}
        onCancel={() => setEditingId(null)}
        onSaved={(homework) => {
          setItems((current) =>
            current.map((item) => (item.id === homework.id ? homework : item)),
          );
          setEditingId(null);
        }}
        onDeleted={(id) => {
          setItems((current) => current.filter((item) => item.id !== id));
          setEditingId(null);
        }}
      />
    );
  }


  const assigned = items.filter(item => item.status === "assigned");
  const drafts = items.filter(item => item.status === "draft");
  const closed = items.filter(item => item.status === "closed");
  const renderRows = (rows: ClassHomework[]) => (
    <ul className={styles.rows}>
      {rows.map(item => {
        const doneCount = completionsByHomework.get(item.id)?.length ?? 0;
        const assignedCount = item.targetStudentIds?.length ?? rosterSize;
        const showDone =
          (["pack_quiz", "pack_flashcards", "homework_template", "graded_track", "picture_cloze", "verb_table",
            "sentence_columns", "word_annotation", "picture_writing", "question_writing", "definition_match",
            "cloze_choice", "cloze_open", "read_and_answer", "picture_story", "writing_prompt", "studio_activity"] as
            ClassHomeworkPayload["type"][]).includes(item.payload.type) &&
          (item.status === "assigned" || item.status === "closed");
        const packTitle = item.payload.type === "pack_quiz"
          ? resolvePackTitleForQuiz(item.payload.quizId, packQuizzes, packTitleById)
          : item.payload.type === "pack_flashcards"
            ? resolvePackTitleForFlashcardSet(item.payload.setId, packFlashcardSets, packTitleById)
            : null;
        return <li key={item.id} className={styles.row} data-assignment-status={item.status}>
          <button type="button" className={styles.rowOpen} onClick={() => setEditingId(item.id)}>
            <span className={styles.rowIdentity}>
              <span className={styles.rowIcon}><ClipboardList size={20} aria-hidden/></span>
              <span className={styles.rowText}><strong>{item.title}</strong><small>{formatHomeworkListSubtitle(item.payload, { packTitle })}</small></span>
            </span>
            <span className={styles.rowMeta}>
              <span className={styles.due}><CalendarDays size={15} aria-hidden/>{item.dueAt ? "Due " + formatDue(item.dueAt) : "No due date"}</span>
              <span className={styles.audience}><UsersRound size={15} aria-hidden/>{item.targetStudentIds === null ? "Everyone" : String(item.targetStudentIds.length) + (item.targetStudentIds.length === 1 ? " student" : " students")}</span>
            </span>
            <span className={styles.rowOutcome}>
              {showDone ? <span className={styles.done} data-complete={assignedCount > 0 && doneCount >= assignedCount}>{assignedCount > 0 ? "Done " + doneCount + "/" + assignedCount : "No students"}</span> : <span className={styles.status} data-status={item.status}>{item.status === "draft" ? "Draft" : item.status === "closed" ? "Closed" : "Assigned"}</span>}
              <span className={styles.openLabel}>{archived ? "View" : item.status === "draft" ? "Continue" : "Open"} <ArrowRight size={16} aria-hidden/></span>
            </span>
          </button>
          <button type="button" className={styles.copyLink} onClick={() => void copyStudentLink(item.id)}
            aria-label={"Copy student link for " + item.title}
            title={copiedId === item.id ? "Copied!" : "Copy student link (opens student login, then Start homework)"}>
            {copiedId === item.id ? <Check size={18} aria-hidden/> : <Link2 size={18} aria-hidden/>}
            <span>{copiedId === item.id ? "Copied!" : "Copy link"}</span>
          </button>
        </li>;
      })}
    </ul>
  );

  return (
    <TeacherPanel className={styles.workPanel} data-class-work>
      <header className={styles.header}>
        <div><h3>Assignments</h3><p>Ready-to-use work for this class. Assigned items appear on students&apos; Learn page.</p></div>
        {!archived && <button type="button" disabled={isPending} onClick={create} className={styles.primary}>
          <Plus size={18} aria-hidden/>{isPending ? "Creating draft…" : "Assign work"}
        </button>}
      </header>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      {!archived && emptyClassHomeworkWarning(rosterSize) ? <p role="status" className={styles.warning}>{emptyClassHomeworkWarning(rosterSize)}</p> : null}
      <section aria-label="Assigned work" className={styles.group}>
        <h4>Assigned work <span className={styles.count}>{assigned.length}</span></h4>
        {assigned.length ? renderRows(assigned) : <p className={styles.empty}>{items.length ? "No assignments are currently open." : "No work assigned yet. Choose Assign work to start a draft."}</p>}
      </section>
      {drafts.length ? <details className={styles.fold} open={!assigned.length && !archived}>
        <summary>Drafts <span className={styles.count}>{drafts.length}</span><ChevronDown size={16} className={styles.chevron} aria-hidden/></summary>
        {renderRows(drafts)}
      </details> : null}
      {closed.length ? <details className={styles.fold}>
        <summary>Closed work <span className={styles.count}>{closed.length}</span><ChevronDown size={16} className={styles.chevron} aria-hidden/></summary>
        {renderRows(closed)}
      </details> : null}
    </TeacherPanel>
  );
}

function HomeworkEditor({
  classId,
  homework,
  archived,
  teacherTier,
  wordPacks,
  packQuizzes,
  packFlashcardSets,
  studioActivities,
  homeworkTrackDrafts,
  finishers,
  nameByStudentId,
  busy,
  onCancel,
  onSaved,
  onDeleted,
}: {
  classId: string;
  homework: ClassHomework;
  archived: boolean;
  teacherTier: TeacherTier;
  wordPacks: TeacherWordPackSummary[];
  packQuizzes: QuizOption[];
  packFlashcardSets: FlashcardSetOption[];
  studioActivities: StudioActivityOption[];
  homeworkTrackDrafts: HomeworkTrackDraftOption[];
  finishers: HomeworkCompletionSummary[];
  nameByStudentId: Map<string, string>;
  busy: boolean;
  onCancel: () => void;
  onSaved: (homework: ClassHomework) => void;
  onDeleted: (id: string) => void;
}) {
  const isLight = teacherTier === "light";
  const gradedFreeze = homework.payload.type === "graded_track"
    ? parseGradedTrackFreezeDocument(homework.payload.document)
    : null;
  const hasCollectionResults = Boolean(gradedFreeze?.collectionDocument);
  const hasLegacyTemplateResults = Boolean(
    gradedFreeze?.primaryDocument || gradedFreeze?.secondaryDocument,
  );
  const rosterStudents = Array.from(nameByStudentId, ([studentId, displayName]) => ({ studentId, displayName }));
  const assignableStudioActivities = studioActivities.filter((activity) =>
    isAssignableStudioHomeworkFormat(activity.format),
  );
  const templateOptions = HOMEWORK_TEMPLATE_IDS.map((id) =>
    getHomeworkTemplateDefinition(id),
  ).filter(
    (definition): definition is NonNullable<typeof definition> =>
      definition !== null && definition.contentStatus === "ready",
  );
  const initialType: HomeworkEditorType =
    isLight && homework.payload.type === "external_note"
      ? assignableStudioActivities.length > 0
        ? "studio_activity"
        : homeworkTrackDrafts.length > 0
          ? "activity_track"
          : "pack_quiz"
      : editorTypeForPayload(homework.payload);
  const typeOptions: ReadonlyArray<readonly [HomeworkEditorType, string]> = isLight
    ? [
        ["studio_activity", "Activity Bank"],
        ["activity_track", "Track Builder"],
        ["pack_quiz", ACTIVITY_LABEL],
        ["pack_flashcards", FLASHCARDS_LABEL],
        ["word_pack_practice", "Word pack practice"],
        ["writing_prompt", "Writing homework"],
        ["homework_template", "Homework template"],
        ["primary_a2_assessment", "Primary A2 assessment"],
        ...(initialType === "frozen_activity"
          ? ([["frozen_activity", "Frozen graded track"]] as const)
          : []),
      ]
    : [
        ["studio_activity", "Activity Bank"],
        ["activity_track", "Track Builder"],
        ["pack_quiz", ACTIVITY_LABEL],
        ["pack_flashcards", FLASHCARDS_LABEL],
        ["word_pack_practice", "Word pack practice"],
        ["external_note", "Note / reminder"],
        ["writing_prompt", "Writing homework"],
        ["homework_template", "Homework template"],
        ["primary_a2_assessment", "Primary A2 assessment"],
        ...(initialType === "frozen_activity"
          ? ([["frozen_activity", "Frozen graded track"]] as const)
          : []),
      ];
  const [title, setTitle] = useState(homework.title);
  const [instructions, setInstructions] = useState(homework.instructions);
  const [dueLocal, setDueLocal] = useState(toDatetimeLocalValue(homework.dueAt));
  const [status, setStatus] = useState(homework.status);
  const [assignToAll, setAssignToAll] = useState(homework.targetStudentIds === null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmEmptyAssign, setConfirmEmptyAssign] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(homework.targetStudentIds ?? rosterStudents.map((student) => student.studentId));
  const [payloadType, setPayloadType] = useState<HomeworkEditorType>(initialType);
  const currentActivityId = activityBankIdForPayload(homework.payload);
  const [studioActivityId, setStudioActivityId] = useState(
    currentActivityId || assignableStudioActivities[0]?.id || "",
  );
  const [trackDraftId, setTrackDraftId] = useState(
    homeworkTrackDrafts[0]?.id ?? "",
  );
  const currentTemplateId =
    homework.payload.type === "homework_template" ? homework.payload.templateId : null;
  const [templateId, setTemplateId] = useState<HomeworkTemplateId>(
    currentTemplateId ?? templateOptions[0]?.id ?? "homework-template-one",
  );
  const [quizId, setQuizId] = useState(
    homework.payload.type === "pack_quiz" ? homework.payload.quizId : "",
  );
  const [flashcardSetId, setFlashcardSetId] = useState(
    homework.payload.type === "pack_flashcards" ? homework.payload.setId : "",
  );
  const [packId, setPackId] = useState(
    homework.payload.type === "word_pack_practice" ? homework.payload.packId : "",
  );
  const [noteBody, setNoteBody] = useState(
    homework.payload.type === "external_note" ? homework.payload.body : "",
  );
  const [writingPrompt, setWritingPrompt] = useState(
    homework.payload.type === "writing_prompt" ? homework.payload.prompt : "",
  );
  const [writingMinWords, setWritingMinWords] = useState(
    homework.payload.type === "writing_prompt" && homework.payload.minWords
      ? String(homework.payload.minWords)
      : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const pending = busy || isPending;

  const buildSource = (): ClassHomeworkSourceInput | null => {
    if (payloadType === "studio_activity") {
      if (!studioActivityId) return null;
      if (currentActivityId === studioActivityId) return null;
      return { type: "studio_activity", activityId: studioActivityId };
    }
    if (payloadType === "activity_track") {
      if (!trackDraftId) return null;
      return { type: "activity_track", trackId: trackDraftId };
    }
    if (payloadType === "homework_template") {
      if (currentTemplateId === templateId) return null;
      return { type: "homework_template", templateId };
    }
    return null;
  };

  const buildPayload = (): ClassHomeworkPayload | null => {
    if (payloadType === "frozen_activity") {
      return homework.payload.type === "graded_track" ? homework.payload : null;
    }
    if (payloadType === "activity_track") {
      return null;
    }
    if (payloadType === "studio_activity") {
      return currentActivityId === studioActivityId ? homework.payload : null;
    }
    if (payloadType === "homework_template") {
      return currentTemplateId === templateId ? homework.payload : null;
    }
    if (payloadType === "primary_a2_assessment") {
      return homework.payload.type === "primary_a2_assessment"
        ? homework.payload
        : {
            type: "primary_a2_assessment",
            definitionId: PRIMARY_A2_ASSESSMENT_ID,
            contentVersion: PRIMARY_A2_ASSESSMENT_PILOT.contentVersion,
            title: PRIMARY_A2_ASSESSMENT_PILOT.title,
            itemCount: assessmentProgress(PRIMARY_A2_ASSESSMENT_PILOT, {}).total,
            frozenAt: new Date().toISOString(),
          };
    }
    if (payloadType === "pack_quiz") {
      const quiz = packQuizzes.find((item) => item.id === quizId);
      if (!quiz) return null;
      return {
        type: "pack_quiz",
        quizId: quiz.id,
        quizTitle: quiz.title,
        questionCount: quiz.questionCount,
      };
    }
    if (payloadType === "pack_flashcards") {
      const set = packFlashcardSets.find((item) => item.id === flashcardSetId);
      if (!set) return null;
      return {
        type: "pack_flashcards",
        setId: set.id,
        setTitle: set.title,
        cardCount: set.cardCount,
      };
    }
    if (payloadType === "word_pack_practice") {
      const pack = wordPacks.find((item) => item.id === packId);
      if (!pack) return null;
      return {
        type: "word_pack_practice",
        packId: pack.id,
        packTitle: pack.title,
        wordCount: pack.wordCount,
      };
    }
    if (payloadType === "writing_prompt") {
      const prompt = writingPrompt.trim();
      if (!prompt) return null;
      const minWords = Number.parseInt(writingMinWords, 10);
      return {
        type: "writing_prompt",
        prompt,
        ...(Number.isFinite(minWords) && minWords > 0 ? { minWords } : {}),
      };
    }
    const body = noteBody.trim();
    if (!body) return null;
    return { type: "external_note", body };
  };

  const save = (nextStatus = status) => {
    setError(null);
    const startedAt = performance.now();
    const source = buildSource();
    const payload = buildPayload();
    if (!payload && !source) {
      setError("Choose a complete homework activity before saving.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveClassHomework({
          homeworkId: homework.id,
          title,
          instructions,
          dueAt: dueLocal ? new Date(dueLocal).toISOString() : null,
          status: nextStatus,
          ...(payload ? { payload } : {}),
          ...(source ? { source } : {}),
          targetStudentIds: assignToAll ? null : selectedStudentIds,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        if (nextStatus === "assigned" && homework.status !== "assigned") {
          recordHomeworkJourneyEvent({
            surface: "teacher",
            name: "assignment_created",
            homeworkId: result.homework.id,
            classId,
            status: "assigned",
            durationMs: Math.max(0, performance.now() - startedAt),
            synthetic: title.trim().startsWith("WKE-003"),
          });
        }
        onSaved(result.homework);
      } catch {
        setError("Could not confirm the save. Your changes are still here. Check your connection and try again.");
      }
    });
  };

  const emptyClassWarning = emptyClassHomeworkWarning(rosterStudents.length);

  /** Ask before assigning homework to a class nobody has joined yet. */
  const requestSave = (nextStatus = status) => {
    if (nextStatus === "assigned" && homework.status !== "assigned" && emptyClassWarning) {
      setConfirmEmptyAssign(true);
      return;
    }
    save(nextStatus);
  };

  const remove = () => {
    setConfirmDelete(false);
    startTransition(async () => {
      const result = await deleteClassHomework(homework.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDeleted(homework.id);
    });
  };

  return (
    <TeacherPanel className={styles.editor} data-work-editor>
      <header className={styles.header}>
        <div><h3>{archived ? "View assignment" : homework.status === "draft" ? "Prepare assignment" : "Edit assignment"}</h3><p>{homework.status === "draft" ? "Choose work, decide who receives it, then assign." : homework.title}</p></div>
        <button
          type="button"
          onClick={onCancel}
          className={styles.secondary}
        >
          <ArrowLeft size={16} aria-hidden/> Back to assignments
        </button>
      </header>

      <label className="block text-sm font-semibold">
        Title
        <input
          value={title}
          disabled={archived || pending}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
        />
      </label>

      <label className={styles.editorField}>
        Activity type
        <select aria-label="Activity type" value={payloadType} disabled={archived || pending} onChange={event => setPayloadType(event.target.value as HomeworkEditorType)}
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal">
          {typeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {payloadType === "pack_quiz" ? <p className={styles.hint}>Catalog activity - MCQ quizzes saved from word packs.</p> : null}
      {payloadType === "pack_flashcards" ? <p className={styles.hint}>Catalog activity - flashcard sets saved from word packs.</p> : null}

      {payloadType === "studio_activity" ? (
        <div className="space-y-1">
          <label className="block text-sm font-semibold">
            Saved Activity Bank item
            <select
              value={studioActivityId}
              disabled={archived || pending}
              onChange={(event) => setStudioActivityId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            >
              <option value="">Select a saved activity…</option>
              {currentActivityId &&
              !assignableStudioActivities.some((activity) => activity.id === currentActivityId) ? (
                <option value={currentActivityId}>
                  {homework.payload.type === "studio_activity"
                    ? homework.payload.title
                    : homework.title}{" "}
                  (frozen source)
                </option>
              ) : null}
              {assignableStudioActivities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.title} — {assignableStudioHomeworkFormatLabel(activity.format)}
                </option>
              ))}
            </select>
          </label>
          {assignableStudioActivities.length === 0 && !currentActivityId ? (
            <p className="text-xs font-normal text-amber-800">
              No assignable Activity Bank items yet.{" "}
              <Link href="/teacher/activity-builder" className="font-semibold underline">
                Build or publish an activity
              </Link>
              , then return here.
            </p>
          ) : (
            <p className="text-xs font-normal text-neutral-500">
              Includes learning tracks, quizzes, listening, matching, writing, and homework
              modules. Students receive a frozen copy.
            </p>
          )}
        </div>
      ) : null}

      {payloadType === "activity_track" ? (
        <div className="space-y-1">
          <label className="block text-sm font-semibold">
            Saved Track Builder item
            <select
              value={trackDraftId}
              disabled={archived || pending}
              onChange={(event) => setTrackDraftId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            >
              <option value="">Select a saved track…</option>
              {homeworkTrackDrafts.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.title} —{" "}
                  {track.mode === "graded"
                    ? "Homework collection"
                    : track.mode === "assessment"
                      ? "Assessment"
                      : "Published practice track"}
                </option>
              ))}
            </select>
          </label>
          {homeworkTrackDrafts.length === 0 ? (
            <p className="text-xs font-normal text-amber-800">
              No assignable server-saved tracks yet.{" "}
              <Link href="/teacher/activity-builder/tracks" className="font-semibold underline">
                Open Track Builder
              </Link>
              , save the track, and publish Practice Tracks to the Activity Bank.
            </p>
          ) : (
            <p className="text-xs font-normal text-neutral-500">
              Homework collections and assessments freeze directly from the saved track. Practice
              tracks use their published Activity Bank copy.
            </p>
          )}
        </div>
      ) : null}

      {payloadType === "homework_template" ? (
        <label className="block text-sm font-semibold">
          Homework template
          <select
            value={templateId}
            disabled={archived || pending}
            onChange={(event) => setTemplateId(event.target.value as HomeworkTemplateId)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
          >
            {templateOptions.map((template) => (
              <option key={template.id} value={template.id}>
                {template.title} — {template.level === "secondary" ? "Secondary" : "Primary"}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {payloadType === "frozen_activity" ? (
        <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
          This assignment keeps its frozen graded-track content. Choose another type only if you
          want to replace it.
        </p>
      ) : null}

      {payloadType === "pack_quiz" ? (
        <div className="space-y-1">
          <label className="block text-sm font-semibold">
            {ACTIVITY_LABEL}
            <select
              value={quizId}
              disabled={archived || pending}
              onChange={(event) => setQuizId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            >
              <option value="">Select a {ACTIVITY_LABEL.toLowerCase()}…</option>
              {packQuizzes.map((quiz) => (
                <option key={quiz.id} value={quiz.id} disabled={quiz.questionCount < 1}>
                  {quiz.title} ({quiz.questionCount} q)
                  {quiz.questionCount < 1 ? " — not ready" : ""}
                </option>
              ))}
            </select>
          </label>
          {packQuizzes.length === 0 ? (
            <PackQuizEmptyHint wordPackCount={wordPacks.length} />
          ) : (
            <p className="text-xs font-normal text-neutral-500">
              Students get a frozen copy of the questions. Editing the quiz later won’t change this
              homework.
            </p>
          )}
        </div>
      ) : null}

      {payloadType === "pack_flashcards" ? (
        <div className="space-y-1">
          <label className="block text-sm font-semibold">
            {FLASHCARDS_LABEL}
            <select
              value={flashcardSetId}
              disabled={archived || pending}
              onChange={(event) => setFlashcardSetId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            >
              <option value="">Select a {FLASHCARDS_LABEL.toLowerCase()} set…</option>
              {packFlashcardSets.map((set) => (
                <option key={set.id} value={set.id} disabled={set.cardCount < 1}>
                  {set.title} ({set.cardCount} card{set.cardCount === 1 ? "" : "s"})
                  {set.cardCount < 1 ? " — not ready" : ""}
                </option>
              ))}
            </select>
          </label>
          {packFlashcardSets.length === 0 ? (
            <PackFlashcardsEmptyHint wordPackCount={wordPacks.length} />
          ) : (
            <p className="text-xs font-normal text-neutral-500">
              Students get a frozen copy of the cards. Editing the set later won’t change this
              homework.
            </p>
          )}
        </div>
      ) : null}

      {payloadType === "word_pack_practice" ? (
        <label className="block text-sm font-semibold">
          Word pack
          <select
            value={packId}
            disabled={archived || pending}
            onChange={(event) => setPackId(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
          >
            <option value="">Select a class word pack…</option>
            {wordPacks.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.title} ({pack.wordCount} words)
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {payloadType === "external_note" ? (
        <label className="block text-sm font-semibold">
          Note for students
          <textarea
            value={noteBody}
            disabled={archived || pending}
            onChange={(event) => setNoteBody(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
          />
        </label>
      ) : null}

      {payloadType === "writing_prompt" ? (
        <div className="space-y-3">
          <label className="block text-sm font-semibold">
            Writing prompt
            <textarea
              value={writingPrompt}
              disabled={archived || pending}
              onChange={(event) => setWritingPrompt(event.target.value)}
              rows={4}
              placeholder="What should students write about?"
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block text-sm font-semibold">
            Minimum words (optional)
            <input
              type="number"
              min={0}
              value={writingMinWords}
              disabled={archived || pending}
              onChange={(event) => setWritingMinWords(event.target.value)}
              className="mt-1 w-full max-w-[12rem] rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <p className="text-xs font-normal text-neutral-500">
            Students write and submit on Primary or Secondary homework. Use assignment instructions
            above for extra guidance.
          </p>
        </div>
      ) : null}

      <div className={styles.editorFields}>
        <label className={styles.editorField}>
          Due date (optional)
          <input type="datetime-local" value={dueLocal} disabled={archived || pending} onChange={event => setDueLocal(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"/>
        </label>
        <label className={styles.editorField}>
          Status
          <select aria-label="Status" value={status} disabled={archived || pending} onChange={event => setStatus(event.target.value as ClassHomework["status"])}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal">
            <option value="draft">Draft</option><option value="assigned">Assigned</option><option value="closed">Closed</option>
          </select>
        </label>
      </div>
      <details className={styles.fold} open={Boolean(homework.instructions.trim())}>
        <summary>Instructions (optional)<ChevronDown size={16} className={styles.chevron} aria-hidden/></summary>
        <label className={styles.instructions}>
          <span className="sr-only">Instructions</span>
          <textarea value={instructions} disabled={archived || pending} onChange={event => setInstructions(event.target.value)} rows={2}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal"/>
        </label>
      </details>

      <fieldset className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
        <legend className="px-1 text-sm font-semibold">Assign to</legend>
        <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md bg-white px-3 py-2 text-sm font-semibold text-neutral-900">
          <input type="checkbox" checked={assignToAll} disabled={archived || pending} onChange={(event) => setAssignToAll(event.target.checked)} className="h-5 w-5 accent-teal-700" />
          Everyone in this class
        </label>
        {!assignToAll ? <div className="grid gap-2 sm:grid-cols-2">{rosterStudents.map((student) => {
          const checked = selectedStudentIds.includes(student.studentId);
          return <label key={student.studentId} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-md bg-white px-3 py-2 text-sm text-neutral-800">
            <input type="checkbox" checked={checked} disabled={archived || pending} onChange={() => setSelectedStudentIds((current) => checked ? current.filter((id) => id !== student.studentId) : [...current, student.studentId])} className="h-5 w-5 accent-teal-700" />
            {student.displayName}
          </label>;
        })}</div> : null}
        {!assignToAll && selectedStudentIds.length === 0 ? <p className="text-xs font-semibold text-red-700">Choose at least one student.</p> : null}
        {emptyClassWarning ? <p role="status" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">{emptyClassWarning}</p> : null}
      </fieldset>

      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}

      {legacyWritingEvidenceNotice(homework.payload.type) ? <p className="text-sm text-neutral-600">{legacyWritingEvidenceNotice(homework.payload.type)}</p> : null}
      {(homework.payload.type === "picture_writing" || homework.payload.type === "question_writing" || homework.payload.type === "pack_quiz" ||
        homework.payload.type === "pack_flashcards" ||
        homework.payload.type === "homework_template" ||
        homework.payload.type === "graded_track" ||
        homework.payload.type === "writing_prompt" ||
        homework.payload.type === "primary_a2_assessment") &&
      (homework.status === "assigned" || homework.status === "closed") ? (
        isLight ? (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-3">
            <p className="text-sm font-semibold text-neutral-900">
              Done {finishers.length}
            </p>
            <p className="mt-1 text-xs text-neutral-600">
              Simple completion count — detailed student lists are available on Teacher Plus.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-3">
            <p className="text-sm font-semibold text-neutral-900">
              Finished ({finishers.length})
            </p>
            {finishers.length === 0 ? (
              <p className="mt-1 text-xs text-neutral-600">No students have finished yet.</p>
            ) : (
              <ul className="mt-2 space-y-1">
                {finishers.map((row) => (
                  <li key={`${row.homeworkId}:${row.studentId}`} className="text-xs text-neutral-700">
                    <span className="font-semibold">
                      {nameByStudentId.get(row.studentId) ?? "Student"}
                    </span>
                    <span className="text-neutral-500">
                      {" "}
                      · {formatDue(row.finishedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      ) : null}

      {homework.payload.type === "primary_a2_assessment" ? (
        <Link
          href={`/teacher/classes/${classId}/assessment-results/${homework.id}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-3 text-sm font-semibold text-teal-800"
        >
          View assessment results
        </Link>
      ) : null}

      {homework.payload.type === "homework_template" || hasLegacyTemplateResults ? (
        <Link
          href={`/teacher/classes/${classId}/homework-template-results/${homework.id}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-3 text-sm font-semibold text-teal-800"
        >
          Review template work
        </Link>
      ) : null}

      {hasCollectionResults ? (
        <Link
          href={`/teacher/classes/${classId}/homework-collection-results/${homework.id}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-violet-700 px-3 text-sm font-semibold text-violet-800"
        >
          Review collection results
        </Link>
      ) : null}

      {homework.payload.type === "writing_prompt" ? (
        <Link
          href={`/teacher/classes/${classId}/homework-writing-results/${homework.id}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-3 text-sm font-semibold text-teal-800"
        >
          Read student writing
        </Link>
      ) : null}

      <div className={styles.editorActions}>
        {status !== "assigned" ? <button type="button" disabled={archived || pending} onClick={() => { setStatus("assigned"); requestSave("assigned"); }} className={styles.primary}>
          Save &amp; assign
        </button> : null}
        <button type="button" disabled={archived || pending} onClick={() => requestSave(status)} className={status === "assigned" ? styles.primary : styles.secondary}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" disabled={archived || pending} onClick={() => setConfirmDelete(true)} className={styles.danger}>Delete</button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${title.trim() || homework.title}”?`}
        message="Students will no longer see this homework. Submitted work for it may no longer be available."
        confirmLabel="Delete homework"
        tone="danger"
        busy={pending}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      <ConfirmDialog
        open={confirmEmptyAssign}
        title="Assign to a class with no students?"
        message={emptyClassWarning}
        confirmLabel="Assign anyway"
        busy={pending}
        onConfirm={() => {
          setConfirmEmptyAssign(false);
          save("assigned");
        }}
        onCancel={() => setConfirmEmptyAssign(false)}
      />
    </TeacherPanel>
  );
}

function PackQuizEmptyHint({ wordPackCount }: { wordPackCount: number }) {
  const copy = packQuizEmptyDropdownCopy(wordPackCount === 0 ? "no_packs" : "no_quizzes");
  return (
    <p className="text-xs font-normal text-neutral-500">
      {copy.body}{" "}
      <Link href={copy.packsHref} className="font-semibold underline underline-offset-2">
        Word packs
      </Link>
      {" · "}
      <Link href={copy.quizzesHref} className="font-semibold underline underline-offset-2">
        Quizzes
      </Link>
    </p>
  );
}

function PackFlashcardsEmptyHint({ wordPackCount }: { wordPackCount: number }) {
  const copy = packFlashcardsEmptyDropdownCopy(wordPackCount === 0 ? "no_packs" : "no_sets");
  return (
    <p className="text-xs font-normal text-neutral-500">
      {copy.body}{" "}
      <Link href={copy.packsHref} className="font-semibold underline underline-offset-2">
        Word packs
      </Link>
      {" · "}
      <Link href={copy.flashcardsHref} className="font-semibold underline underline-offset-2">
        Flashcards
      </Link>
    </p>
  );
}
