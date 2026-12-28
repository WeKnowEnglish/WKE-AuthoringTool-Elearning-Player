"use client";

import { CalendarDays, ChevronDown, Laptop, Radio, RotateCw, Video } from "lucide-react";
import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { ConfirmDialog } from "@/components/teacher/ConfirmDialog";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { diagnosticFetch } from "@/lib/collab-diagnostics/client";
import type { ClassLesson } from "@/lib/class-lessons/types";
import type { ClassLiveState } from "@/lib/class-schedule/live-state-types";
import { reserveTeacherClassroomWindow } from "@/lib/virtual-classroom/teacher-window";
import { setVirtualClassroomContext } from "@/lib/virtual-classroom/client-context";
import { classLaunchPresentation, type ClassLaunchAction } from "@/lib/teacher/class-launch-presentation";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import { ClassWorkspaceLink } from "./workspace/ClassWorkspaceLink";
import hubStyles from "./class-hub/ClassHub.module.css";
import deskStyles from "./workspace/TeachingDesk.module.css";

type Props = {
  classId: string;
  archived: boolean;
  compact?: boolean;
  /** Presentation only for the selected class on Teaching Desk; lifecycle remains shared. */
  deskOverview?: boolean;
  hasFutureMeeting?: boolean;
  activeSession?: { sessionId: string; joinCode: string; classLessonId?: string | null } | null;
  readyLessons?: ClassLesson[];
};
type HostMode = "early" | "live" | "extra";
type RoomWindow = ReturnType<typeof reserveTeacherClassroomWindow>;
const primary = hubStyles.launchPrimary;
const secondary = hubStyles.launchSecondary;

export function VirtualClassroomClassPanel({ classId, archived, activeSession, readyLessons = [], compact = false, deskOverview = false, hasFutureMeeting = false }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [liveState, setLiveState] = useState<ClassLiveState | null>(null);
  const [checking, setChecking] = useState(false);
  const [confirmExtra, setConfirmExtra] = useState(false);
  const [opened, setOpened] = useState(false);
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const checkVersion = useRef(0);
  const [deskExpanded, setDeskExpanded] = useState(false);
  const deskDetailsId = useId();

  const readLiveState = useCallback(async () => {
    const res = await fetch(`/api/virtual-classroom/class/${encodeURIComponent(classId)}/live-state`, { cache: "no-store" });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !["none", "idle", "waiting", "live", "ended"].includes(payload.phase)) {
      throw new Error(payload.error ?? "Could not check the scheduled classroom.");
    }
    return payload as ClassLiveState;
  }, [classId]);

  const refreshLiveState = useCallback(async () => {
    if (archived) return;
    const version = ++checkVersion.current;
    setChecking(true);
    try {
      const state = await readLiveState();
      if (version === checkVersion.current) { setLiveState(state); setCheckError(null); }
    } catch (cause) {
      if (version === checkVersion.current) setCheckError((cause as Error).message);
    } finally {
      if (version === checkVersion.current) setChecking(false);
    }
  }, [archived, readLiveState]);

  const invalidateCheck = useCallback(() => { ++checkVersion.current; }, []);
  useEffect(() => {
    if (archived) return;
    const initial = window.setTimeout(() => void refreshLiveState(), 0);
    const timer = window.setInterval(() => { if (!busyRef.current) void refreshLiveState(); }, 30_000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); invalidateCheck(); };
  }, [archived, refreshLiveState, invalidateCheck]);

  const reopen = async (sessionId: string, roomWindow: RoomWindow) => {
    if (/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(sessionId)) {
      setOpened(roomWindow.open(`/beta-live/${encodeURIComponent(sessionId)}`, href => router.push(href)));
      return;
    }
    const response = await fetch(`/api/virtual-classroom/${sessionId}/restore`, { method: "POST" });
    const payload = (await response.json()) as {
      error?: string; sessionId?: string; joinCode?: string; roomId?: string; classId?: string; classLinkedNativeRealtime?: boolean;
      classLessonId?: string | null; userId?: string; displayName?: string;
    };
    if (!response.ok || !payload.sessionId || !payload.joinCode || !payload.roomId || !payload.userId) {
      throw new Error(payload.error ?? "Could not reopen session.");
    }
    setVirtualClassroomContext({
      sessionId: payload.sessionId, joinCode: payload.joinCode, roomId: payload.roomId,
      classId: payload.classId ?? classId, classLinkedNativeRealtime: payload.classLinkedNativeRealtime,
      classLessonId: payload.classLessonId ?? (activeSession?.sessionId === sessionId ? activeSession.classLessonId : null) ?? null,
      role: "host", userId: payload.userId, displayName: payload.displayName ?? "Teacher",
      returnHref: `/teacher/classes/${encodeURIComponent(classId)}`,
    });
    setOpened(roomWindow.open(`/teacher/virtual-classroom/${payload.sessionId}`, href => router.push(href)));
  };

  const run = async (intent: HostMode | "resume") => {
    if (busyRef.current || archived || !liveState || checkError || checking) return;
    // Preserve popup reservation within the teacher's click, before network I/O.
    const roomWindow = reserveTeacherClassroomWindow(classId);
    busyRef.current = true; setBusy(true); setError(null); setOpened(false);
    // An earlier poll must not replace the preflight state with stale data.
    ++checkVersion.current; setChecking(false);
    try {
      let fresh: ClassLiveState;
      try {
        fresh = await readLiveState();
        setLiveState(fresh); setCheckError(null);
      } catch (cause) {
        setCheckError((cause as Error).message); throw cause;
      }
      const presentation = classLaunchPresentation(fresh);
      if (presentation.active) {
        if (!fresh.sessionId || !fresh.canTeacherJoinVideo) throw new Error("Classroom changed. Retry the status before starting another room.");
        // A second tab may have opened this room during the last poll. Only
        // promote an existing scheduled prep/waiting room; otherwise resume it.
        const promote = intent === "live" && fresh.kind === "scheduled" && fresh.canTeacherStartNow &&
          (fresh.classPhase === "prep" || fresh.classPhase === "waiting") && fresh.phase !== "live";
        if (!promote) { await reopen(fresh.sessionId, roomWindow); return; }
      } else if (intent === "resume") {
        throw new Error("This room is no longer available. Choose the updated class action.");
      }
      if (intent === "early" && !fresh.canTeacherOpenEarly ||
          intent === "live" && (!fresh.canTeacherStartNow || fresh.kind !== "scheduled")) {
        throw new Error("Class times have changed. Choose the updated class action.");
      }
      const classLessonId = readyLessons.some(lesson => lesson.id === selectedLessonId) ? selectedLessonId : null;
      const response = await diagnosticFetch(
        `/api/virtual-classroom/class/${classId}/host`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Virtual Classroom", classLessonId, mode: intent, nativeClassLinkedSupported: true }) },
        { phase: "classroom", name: "vc.class_host", detail: { activity: "classroom", commandType: "CLASS_HOST", mode: intent } },
      );
      const payload = (await response.json()) as {
        error?: string; sessionId?: string; joinCode?: string; roomId?: string; classId?: string; classLinkedNativeRealtime?: boolean;
        classLessonId?: string | null; userId?: string; displayName?: string; classPhase?: string; runtime?: "beta";
      };
      if (response.ok && payload.runtime === "beta" && payload.sessionId) {
        setOpened(roomWindow.open(`/beta-live/${encodeURIComponent(payload.sessionId)}`, href => router.push(href)));
      } else {
        if (!response.ok || !payload.sessionId || !payload.joinCode || !payload.roomId || !payload.userId) {
          throw new Error(payload.error ?? "Could not start Virtual Classroom.");
        }
        setVirtualClassroomContext({
          sessionId: payload.sessionId, joinCode: payload.joinCode, roomId: payload.roomId,
          classId: payload.classId ?? classId, classLinkedNativeRealtime: payload.classLinkedNativeRealtime, classLessonId: payload.classLessonId ?? classLessonId,
          role: "host", userId: payload.userId, displayName: payload.displayName ?? "Teacher",
          returnHref: `/teacher/classes/${encodeURIComponent(classId)}`,
        });
        setOpened(roomWindow.open(`/teacher/virtual-classroom/${payload.sessionId}`, href => router.push(href)));
      }
      router.refresh();
      await refreshLiveState();
    } catch (cause) {
      roomWindow.cancel(); setError((cause as Error).message ?? "Classroom could not open.");
    } finally {
      setConfirmExtra(false); busyRef.current = false; setBusy(false);
    }
  };

  const model = classLaunchPresentation(liveState, Boolean(checkError), archived);
  const launch = (action: ClassLaunchAction) => {
    if (action.action === "retry") { setError(null); void refreshLiveState(); }
    else if (action.action === "extra") setConfirmExtra(true);
    else void run(action.action);
  };
  const immediate = model.primary && ["resume", "live", "retry"].includes(model.primary.action) ? model.primary : null;
  const deskStatus = hasFutureMeeting && model.label === "No upcoming slot" ? "No live opening right now" : model.label;
  const boundLessonTitle = activeSession?.sessionId === liveState?.sessionId && activeSession?.classLessonId
    ? readyLessons.find(lesson => lesson.id === activeSession.classLessonId)?.title ?? "Staged lesson" : null;

  return (
    <TeacherPanel className={compact ? "!p-0 !border-0 !bg-transparent !shadow-none" : "!p-5 sm:!p-7"}>
      {deskOverview && !archived ? <div className={deskStyles.deskLaunchBar}>
        {immediate ? <button type="button" disabled={busy || checking} className={deskStyles.deskLaunchPrimary} onClick={() => launch(immediate)}>
          {immediate.action === "retry" ? <RotateCw size={17} aria-hidden/> : <Radio size={17} aria-hidden/>}{busy ? "Opening…" : checking ? "Checking…" : immediate.label}
        </button> : <button type="button" className={deskStyles.deskLaunchPrimary} aria-expanded={deskExpanded} aria-controls={deskDetailsId} onClick={() => setDeskExpanded(value => !value)}><Video size={17} aria-hidden/>Classroom<ChevronDown size={15} aria-hidden/></button>}
        <ClassWorkspaceLink classId={classId} href={classHubTabHref(classId,"overview")} className={deskStyles.deskLaunchSecondary}>Open class</ClassWorkspaceLink>
        {immediate ? <button type="button" className={deskStyles.deskLaunchOptions} aria-expanded={deskExpanded} aria-controls={deskDetailsId} onClick={() => setDeskExpanded(value => !value)}>Classroom options <ChevronDown size={15} aria-hidden/></button> : null}
        {!deskExpanded && (checkError || error) ? <p role="alert" className={deskStyles.deskLaunchNotice}>{error || checkError}</p> : null}
        {!deskExpanded && opened ? <p role="status" className={deskStyles.deskLaunchNotice}>Classroom opened in its own window.</p> : null}
      </div> : null}
      <div id={deskOverview ? deskDetailsId : undefined} data-desk-expanded={deskOverview ? deskExpanded : undefined} className={(deskOverview ? deskStyles.deskLaunchDetails + " " : "") + "flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:gap-5"}>
        <div aria-hidden className={`hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl ${compact ? "!hidden" : "sm:flex"} ${hubStyles.launchIcon}`}>
          <Laptop size={36} strokeWidth={2.1} />
        </div>
        <div className={`min-w-0 flex-1 ${compact ? "space-y-2" : "space-y-3"}`}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 hidden={compact} className={`text-2xl font-bold tracking-tight sm:text-3xl ${hubStyles.launchTitle}`}>{archived ? "Past class" : "Ready to teach?"}</h2>
            <span role="status" data-state={checkError ? "error" : liveState?.classPhase === "prep" && !archived ? "warning" : model.active && liveState?.classPhase === "live" ? "success" : "default"} className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${hubStyles.statusPill}`}>
              <CalendarDays size={16} aria-hidden className="shrink-0" />{deskOverview ? <><span className={deskStyles.desktopLaunchLabel}>{model.label}</span><span className={deskStyles.mobileLaunchLabel}>{deskStatus}</span></> : model.label}
            </span>
          </div>
          {archived ? <p className={`text-sm ${hubStyles.muted}`}>View past work or restore the class in Options before teaching again.</p> : <>
            {liveState?.occurrenceLabel ? <p className={`text-sm ${hubStyles.foreground}`}>{liveState.occurrenceLabel}</p> : null}
            {liveState?.classPhase === "prep" && !checkError ? <p className={`text-sm font-medium ${hubStyles.warningText}`}>Teacher preparation only. Students cannot join yet.</p>
              : !checkError && (liveState?.canStudentEnterWaiting || liveState?.canStudentEnterLive) ? <p className={`text-sm font-medium ${hubStyles.successText}`}>Students can see this class and join now.</p>
              : liveState?.phase === "idle" && liveState.waitingOpensAt && !checkError ? <p className={`text-sm ${hubStyles.muted}`}>
                  Waiting opens {new Date(liveState.waitingOpensAt).toLocaleString()}
                  {liveState.autoLiveAt ? ` · Auto-live ${new Date(liveState.autoLiveAt).toLocaleString()}` : ""}
                </p> : null}
            {!checkError && model.active && liveState?.joinCode ? <p className={`text-sm ${hubStyles.foreground}`}>
              Live session code <span className={`rounded px-2 py-0.5 font-mono font-semibold ${hubStyles.liveCode}`}>{liveState.joinCode}</span>
              {boundLessonTitle ? <> · Lesson <span className="font-semibold">{boundLessonTitle}</span></> : null}
            </p> : null}
            {checkError ? <p role="alert" className={`text-sm ${hubStyles.errorText}`}>{checkError} No new room has been started.</p> : null}
            <div className={`flex flex-col gap-3 ${compact ? "" : "lg:flex-row lg:items-end"}`}>
              {!model.active && liveState && !checkError ? <label className={`min-w-0 flex-1 text-sm font-semibold ${hubStyles.foreground}`}>
                Today&apos;s lesson (optional)
                <select value={selectedLessonId} disabled={busy || checking} onChange={event => setSelectedLessonId(event.target.value)}
                  className={`mt-1 block min-h-11 w-full min-w-0 rounded-xl px-3 py-2 text-sm font-normal ${hubStyles.input}`}>
                  <option value="">No lesson selected</option>
                  {readyLessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title} ({lesson.steps.length} step{lesson.steps.length === 1 ? "" : "s"})</option>)}
                </select>
              </label> : null}
              <div className="flex flex-wrap gap-2">
                {model.primary ? <button type="button" disabled={busy || checking} className={primary + (deskOverview && immediate ? " " + deskStyles.duplicateImmediate : "")} onClick={() => launch(model.primary!)}>
                  {model.primary.action === "retry" ? <RotateCw size={17} aria-hidden /> : <Radio size={19} aria-hidden />}
                  {busy ? "Opening…" : checking ? "Checking…" : model.primary.label}
                </button> : null}
                {model.secondary ? <button type="button" disabled={busy || checking} className={secondary} onClick={() => launch(model.secondary!)}>
                  <Laptop size={18} aria-hidden />{model.secondary.label}
                </button> : null}
              </div>
            </div>
            {model.secondary?.action === "early" && liveState?.phase === "idle" ? <p className={`text-xs ${hubStyles.muted}`}>Prepare room is for the teacher only until the scheduled waiting window.</p> : null}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <ClassWorkspaceLink classId={classId} href={classHubTabHref(classId, "schedule")} className={`text-sm font-semibold underline underline-offset-4 ${hubStyles.accentLink}`}>Schedule a class</ClassWorkspaceLink>
              {compact ? <ClassWorkspaceLink classId={classId} href={classHubTabHref(classId,"overview")} className={`text-sm font-semibold underline underline-offset-4 ${hubStyles.accentLink} ${deskOverview ? deskStyles.desktopLaunchLabel : ""}`}>Open class</ClassWorkspaceLink> : null}
              {!model.active && model.primary?.action === "live" ? <button type="button" disabled={busy || checking} onClick={() => setConfirmExtra(true)} className={`text-sm font-medium underline ${hubStyles.muted}`}>Start an unscheduled class instead</button> : null}
            </div>
            {error ? <p role="alert" className={`text-sm ${hubStyles.errorText}`}>{error}</p> : null}
            {opened ? <p role="status" className={`text-sm ${hubStyles.successText}`}>Classroom opened in its own window. Keep working here.</p> : null}
          </>}
        </div>
      </div>
      <ConfirmDialog open={confirmExtra} title="Start an unscheduled class?" message="This starts a temporary live classroom without a schedule slot. Enrolled students can see it and join from their classroom. If your class is already open, we will resume that room instead."
        confirmLabel="Start unscheduled class" busy={busy || checking} onConfirm={() => { if (!checking && !checkError) void run("extra"); else setConfirmExtra(false); }} onCancel={() => setConfirmExtra(false)} />
    </TeacherPanel>
  );
}
