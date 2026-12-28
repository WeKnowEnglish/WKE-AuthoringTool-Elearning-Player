"use client";

import dynamic from "next/dynamic";

import {
  useBroadcastEvent,
  useEventListener,
  useStorage,
} from "@liveblocks/react/suspense";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { DailyVideoDock } from "@/components/virtual-classroom/daily/DailyVideoDock";
import { ClassroomRoom } from "@/components/virtual-classroom/ClassroomRoom";
import { GlobalTimerBanner } from "@/components/virtual-classroom/GlobalTimerPanel";
import { StudentSessionChrome } from "@/components/virtual-classroom/StudentSessionChrome";
import { useLobbyPresence } from "@/components/virtual-classroom/useLobbyPresence";
import { useClassroomRealtimeShadowPresence } from "@/components/virtual-classroom/useClassroomRealtimeShadowPresence";
import { VirtualClassroomLiveProvider } from "@/components/virtual-classroom/VirtualClassroomLiveProvider";
import { ClassroomConnectionStatus, VirtualClassroomRoomShell } from "@/components/virtual-classroom/VirtualClassroomRoomShell";
import { launchWhiteboardInLearn } from "@/lib/virtual-classroom/client/launch-whiteboard";
import {
  collabDiagnosticExportEnabled,
  collabDiagnosticPanelEnabled,
  exportCollabDiagnosticEvents,
} from "@/lib/collab-diagnostics/client";
import { diagnosticFetch, recordAppDiagnostic } from "@/lib/app-diagnostics/client";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";
import {
  clearVirtualClassroomContext,
  getVirtualClassroomContext,
  setVirtualClassroomContext,
} from "@/lib/virtual-classroom/client-context";
import { DAILY_RETRY_DELAYS_MS, canRetryDailyRequest } from "@/lib/daily/recovery";
import { resolveVirtualClassroomExitHref } from "@/lib/virtual-classroom/exit-href";
import {
  normalizeVirtualClassroomLearnActivity,
  normalizeVirtualClassroomLearnStage,
  normalizeLearnStudentPensEnabled,
  normalizeVirtualClassroomUiMode,
  type VirtualClassroomLearnActivity,
  type VirtualClassroomLearnStage as LearnStageId,
  type VirtualClassroomUiMode,
} from "@/lib/virtual-classroom/runtime-contract";
import { readLiveObjectField } from "@/lib/whiteboard/liveblocks/storage-read";
import type { WhiteboardSessionContext } from "@/lib/whiteboard/liveblocks/identity";
import {
  classroomRealtimeAnnouncementPilotEnabled,
  classroomRealtimeLearnNavigationPilotEnabled,
  classroomRealtimeLifecyclePilotEnabled,
  classroomRealtimeLearnPensPilotEnabled,
  classroomRealtimeNativeShellPilotEnabled,
  classroomRealtimePointsPilotEnabled,
  classroomRealtimePickerGroupsPilotEnabled,
  classroomRealtimePresenceRosterPilotEnabled,
  classroomRealtimeRandomiserPilotEnabled,
  classroomRealtimeStatusPilotEnabled,
  classroomRealtimeTimerPilotEnabled,
} from "@/lib/classroom-realtime/shadow-mode";
import {
  normalizeGlobalTimerState,
  type GlobalTimerState,
} from "@/lib/classroom-tools/timer";
import {
  normalizeRandomiserState,
  type RandomiserState,
} from "@/lib/classroom-tools/dice";
import {
  normalizeSessionPointsState,
  type SessionPointsState,
} from "@/lib/virtual-classroom/tools/points";
import {
  normalizeStudentPickerState,
  type StudentPickerState,
} from "@/lib/classroom-tools/picker";
import {
  normalizeGroupSetState,
  type GroupSetState,
} from "@/lib/virtual-classroom/tools/groups";
import {
  normalizeClassroomStatusState,
  type ClassroomStatusState,
} from "@/lib/virtual-classroom/tools/status";
import {
  normalizeVirtualClassroomPresentation,
  type VirtualClassroomPresentation,
} from "@/lib/virtual-classroom/presentation";

// Load learning tools only when their view is opened; keep video entry light.
const VirtualClassroomLearnControls = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomLearnControls").then((module) => module.VirtualClassroomLearnControls),
  { ssr: false, loading: () => <p role="status" className="p-3 text-sm text-slate-600">Opening learning tools…</p> },
);

const VirtualClassroomLearnStage = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomLearnStage").then((module) => module.VirtualClassroomLearnStage),
  { ssr: false, loading: () => <p role="status" className="p-3 text-sm text-slate-600">Opening learning tools…</p> },
);

const VirtualClassroomNativeSessionView = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomNativeSessionView").then((module) => module.VirtualClassroomNativeSessionView),
  { ssr: false, loading: () => <p role="status" className="p-3 text-sm text-slate-600">Opening classroom…</p> },
);

type Props = {
  sessionId: string;
  role: "host" | "member";
  userId: string;
  displayName: string;
  classId: string;
  joinCode: string;
};

type ClientContext = NonNullable<ReturnType<typeof getVirtualClassroomContext>>;

function readRuntimeField<T>(root: unknown, key: string): T | null {
  const runtime = (root as { runtime?: { get?: (k: string) => unknown } & Record<string, unknown> })
    .runtime;
  if (!runtime) return null;
  if (typeof runtime.get === "function") return (runtime.get(key) as T) ?? null;
  return ((runtime as Record<string, unknown>)[key] as T) ?? null;
}

export function VirtualClassroomSessionView({
  sessionId,
  role,
  userId,
  displayName,
  classId,
  joinCode,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [studyDock, setStudyDock] = useState<HTMLDivElement | null>(null);
  const [snapshotCheck, setSnapshotCheck] = useState<string | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<{
    uiMode?: VirtualClassroomUiMode;
    learnStage?: LearnStageId;
  } | null>(null);
  const rosterSyncAttempted = useRef(false);
  const broadcast = useBroadcastEvent();

  const roomTitle = useStorage((root) => readRuntimeField<string>(root, "title"));
  const liveblocksStatus = useStorage((root) => readRuntimeField<string>(root, "status") ?? "active");
  const liveblocksUiMode = useStorage((root) =>
    normalizeVirtualClassroomUiMode(readRuntimeField<string>(root, "uiMode")),
  );
  const liveblocksLearnStage = useStorage((root) =>
    normalizeVirtualClassroomLearnStage(readRuntimeField(root, "learnStage")),
  );
  const liveblocksLearnActivity = useStorage((root) =>
    normalizeVirtualClassroomLearnActivity(readRuntimeField(root, "learnActivity")),
  );
  const liveblocksLearnPresentation = useStorage((root) =>
    normalizeVirtualClassroomPresentation(readRuntimeField(root, "learnPresentation")),
  );
  const liveblocksLearnStudentPensEnabled = useStorage((root) =>
    normalizeLearnStudentPensEnabled(readRuntimeField(root, "learnStudentPensEnabled")),
  );
  const liveblocksAnnouncement = useStorage(
    (root) => readRuntimeField<string | null>(root, "announcement"),
  );
  const liveblocksActiveActivity = useStorage((root) =>
    readRuntimeField<{
      kind: "whiteboard" | "document" | "word_cards" | "secret_roles" | null;
      joinCode: string | null;
      label: string | null;
      roundId?: string | null;
      roomId?: string | null;
    }>(root, "activeActivity"),
  );

  const memberEntries = useStorage((root) => {
    const members = (root as unknown as { members?: unknown }).members;
    if (!members || typeof members !== "object") return [] as { id: string; name: string; role: string }[];
    if (typeof (members as { entries?: unknown }).entries === "function") {
      const out: { id: string; name: string; role: string }[] = [];
      for (const [id, raw] of (members as { entries: () => IterableIterator<[string, unknown]> }).entries()) {
        const m = raw as { get?: (k: string) => unknown; name?: string; role?: string };
        out.push({
          id,
          name: typeof m.get === "function" ? (m.get("name") as string) : (m.name ?? id),
          role: typeof m.get === "function" ? (m.get("role") as string) : (m.role ?? "member"),
        });
      }
      return out;
    }
    return Object.entries(members as Record<string, { name?: string; role?: string }>).map(
      ([id, m]) => ({
        id,
        name: m.name ?? id,
        role: m.role ?? "member",
      }),
    );
  });

  const liveblocksCurrentPickIds = useStorage((root) => {
    const picker = readLiveObjectField<{ currentStudentIds?: string[] }>(
      (root as { runtime?: unknown }).runtime,
      "picker",
    );
    return picker?.currentStudentIds ?? [];
  });

  const shadowHealth = useClassroomRealtimeShadowPresence({
    sessionId,
    classId,
    userId,
    displayName,
    role,
  });
  const lifecyclePilot = classroomRealtimeLifecyclePilotEnabled();
  const status = lifecyclePilot
    ? shadowHealth.runtimePatch?.status ?? shadowHealth.runtimeSnapshot?.status ?? liveblocksStatus
    : liveblocksStatus;
  const activeActivity = lifecyclePilot
    ? shadowHealth.runtimePatch && Object.hasOwn(shadowHealth.runtimePatch, "activeActivity")
      ? shadowHealth.runtimePatch.activeActivity ?? null
      : shadowHealth.runtimeSnapshot?.activeActivity ?? liveblocksActiveActivity
    : liveblocksActiveActivity;
  const presenceAttendanceMembers = classroomRealtimePresenceRosterPilotEnabled()
    ? shadowHealth.participants.map((participant) => ({
        id: participant.userId,
        name: participant.displayName,
        role: participant.role === "teacher" ? "host" : "member",
      }))
    : null;
  const announcement =
    classroomRealtimeAnnouncementPilotEnabled() && shadowHealth.runtimeSnapshot
      ? shadowHealth.runtimeSnapshot.announcement
      : liveblocksAnnouncement;
  const snapshotLearnNavigation = classroomRealtimeLearnNavigationPilotEnabled()
    ? shadowHealth.runtimeSnapshot
    : null;
  const liveNavigationPatch = classroomRealtimeLearnNavigationPilotEnabled()
    ? shadowHealth.runtimePatch
    : null;
  const committedUiMode = liveNavigationPatch?.uiMode ?? snapshotLearnNavigation?.uiMode ?? liveblocksUiMode;
  const committedLearnStage =
    liveNavigationPatch?.learnStage ?? snapshotLearnNavigation?.learnStage ?? liveblocksLearnStage;
  const uiMode = pendingNavigation?.uiMode ?? committedUiMode;
  const learnStage = pendingNavigation?.learnStage ?? committedLearnStage;
  useEffect(() => {
    if (!pendingNavigation) return;
    if ((!pendingNavigation.uiMode || pendingNavigation.uiMode === committedUiMode) &&
        (!pendingNavigation.learnStage || pendingNavigation.learnStage === committedLearnStage)) {
      setPendingNavigation(null);
      return;
    }
    // Never leave the teacher indefinitely on an unconfirmed local view.
    const timeout = window.setTimeout(() => {
      setPendingNavigation(null);
      setError("Classroom navigation is taking longer than expected. Please try again.");
    }, 10_000);
    return () => window.clearTimeout(timeout);
  }, [committedUiMode, committedLearnStage, pendingNavigation]);
  const learnActivity =
    liveNavigationPatch && Object.hasOwn(liveNavigationPatch, "learnActivity")
      ? liveNavigationPatch.learnActivity ?? null
      : snapshotLearnNavigation?.learnActivity ?? liveblocksLearnActivity;
  const learnPresentation =
    liveNavigationPatch && Object.hasOwn(liveNavigationPatch, "learnPresentation")
      ? liveNavigationPatch.learnPresentation ?? null
      : snapshotLearnNavigation?.learnPresentation ?? liveblocksLearnPresentation;

  useEffect(() => {
    recordAppDiagnostic(role === "host" ? "teacher" : "student", "virtual-classroom", "classroom_view_changed", {
      sessionId, uiMode, learnStage, activityKind: activeActivity?.kind ?? null,
    });
  }, [role, sessionId, uiMode, learnStage, activeActivity?.kind]);
  const learnStudentPensEnabled =
    classroomRealtimeLearnPensPilotEnabled() && shadowHealth.runtimeSnapshot
      ? shadowHealth.runtimeSnapshot.learnStudentPensEnabled
      : liveblocksLearnStudentPensEnabled;
  const realtimeTimer: GlobalTimerState | null = classroomRealtimeTimerPilotEnabled()
    ? normalizeGlobalTimerState(shadowHealth.runtimePatch?.tools?.timer) ??
      normalizeGlobalTimerState(shadowHealth.runtimeSnapshot?.tools?.timer)
    : null;
  const realtimeRandomiser: RandomiserState | null = classroomRealtimeRandomiserPilotEnabled()
    ? normalizeRandomiserState(shadowHealth.runtimePatch?.tools?.randomiser) ??
      normalizeRandomiserState(shadowHealth.runtimeSnapshot?.tools?.randomiser)
    : null;
  const realtimePoints: SessionPointsState | null = classroomRealtimePointsPilotEnabled()
    ? normalizeSessionPointsState(shadowHealth.runtimePatch?.tools?.points) ??
      normalizeSessionPointsState(shadowHealth.runtimeSnapshot?.tools?.points)
    : null;
  const realtimePicker: StudentPickerState | null = classroomRealtimePickerGroupsPilotEnabled()
    ? normalizeStudentPickerState(shadowHealth.runtimePatch?.tools?.picker) ??
      normalizeStudentPickerState(shadowHealth.runtimeSnapshot?.tools?.picker)
    : null;
  const realtimeGroupSet: GroupSetState | null = classroomRealtimePickerGroupsPilotEnabled()
    ? normalizeGroupSetState(shadowHealth.runtimePatch?.tools?.groupSet) ??
      normalizeGroupSetState(shadowHealth.runtimeSnapshot?.tools?.groupSet)
    : null;
  const realtimeStatus: ClassroomStatusState | null = classroomRealtimeStatusPilotEnabled()
    ? normalizeClassroomStatusState(shadowHealth.runtimePatch?.tools?.classroomStatus) ??
      normalizeClassroomStatusState(shadowHealth.runtimeSnapshot?.tools?.classroomStatus)
    : null;
  const currentPickIds = realtimePicker?.currentStudentIds ?? liveblocksCurrentPickIds;

  useLobbyPresence(sessionId, !ended && status !== "ended");

  useEventListener(({ event }) => {
    const type = (event as { type?: string }).type;
    if (type === "SESSION_ENDED") {
      setEnded(true);
    }
  });

  useEffect(() => {
    if (status === "ended") {
      setEnded(true);
    }
  }, [status]);

  useEffect(() => {
    if (role !== "host" || ended || status === "ended") return;
    if (rosterSyncAttempted.current) return;
    rosterSyncAttempted.current = true;
    void fetch(`/api/virtual-classroom/${sessionId}/tools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "SYNC_ROSTER" }),
    }).catch(() => undefined);
  }, [ended, role, sessionId, status]);

  const endSession = useCallback(async () => {
    if (!window.confirm("End Virtual Classroom for everyone? Students will be disconnected.")) {
      return;
    }
    setBusy("end");
    setError(null);
    try {
      const res = await fetch(`/api/virtual-classroom/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "END_SESSION" }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(payload.error ?? "Could not end session.");
      broadcast({ type: "SESSION_ENDED" } as never);
      // Keep client context until "Back to class" so returnHref + export mid-step work.
      setEnded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setBusy(null);
    }
  }, [broadcast, sessionId]);

  const exitHref = useCallback(() => {
    const ctx = getVirtualClassroomContext();
    return resolveVirtualClassroomExitHref({
      role,
      classId: classId || ctx?.classId || null,
      returnHref: ctx?.returnHref,
    });
  }, [role, classId]);

  const leaveSession = useCallback(() => {
    if (!window.confirm("Leave this classroom? You can rejoin from your class page.")) {
      return;
    }
    const href = exitHref();
    clearVirtualClassroomContext();
    router.push(href);
  }, [exitHref, router]);

  const launchWhiteboard = useCallback(async (background?: {
    url: string;
    assetId?: string | null;
    title?: string;
  }): Promise<WhiteboardSessionContext | null> => {
    setBusy("whiteboard");
    setError(null);
    try {
      const stageRequest = fetch(`/api/virtual-classroom/${sessionId}/tools`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "SET_LEARN_STAGE", stage: "whiteboard" }),
      }).catch(() => undefined);
      const next = await launchWhiteboardInLearn({ sessionId, displayName, background });
      await stageRequest;
      return next;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed.");
      return null;
    } finally {
      setBusy(null);
    }
  }, [displayName, sessionId]);

  const annotatePresentation = useCallback(() => {
    if (!learnPresentation || learnPresentation.kind !== "image") return;
    void launchWhiteboard({
      url: learnPresentation.url,
      assetId: learnPresentation.mediaAssetId ?? null,
      title: learnPresentation.title,
    });
  }, [launchWhiteboard, learnPresentation]);

  const runToolCommand = useCallback(
    async (command: Record<string, unknown>) => {
      // Respond immediately for the teacher, then reconcile with the shared
      // server state. Failed commands restore the last confirmed view.
      const navigation = command.type === "SET_UI_MODE"
        ? { uiMode: normalizeVirtualClassroomUiMode(command.mode) }
        : command.type === "SET_LEARN_STAGE"
          ? { learnStage: normalizeVirtualClassroomLearnStage(command.stage) }
          : null;
      if (navigation) setPendingNavigation(navigation);
      setBusy("tools");
      setError(null);
      try {
        const res = await diagnosticFetch(`/api/virtual-classroom/${sessionId}/tools`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command),
        }, {
          surface: role === "host" ? "teacher" : "student",
          phase: "virtual-classroom",
          name: "classroom_tool_command",
          detail: { sessionId, commandType: typeof command.type === "string" ? command.type : "unknown" },
        });
        const payload = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(payload.error ?? "Tool command failed.");
      } catch (err) {
        if (navigation) setPendingNavigation(null);
        setError(err instanceof Error ? err.message : "Failed.");
      } finally {
        setBusy(null);
      }
    },
    [role, sessionId],
  );

  const setUiMode = useCallback(
    (mode: VirtualClassroomUiMode) => {
      void runToolCommand({ type: "SET_UI_MODE", mode });
    },
    [runToolCommand],
  );

  const setLearnStage = useCallback(
    (stage: LearnStageId) => {
      void runToolCommand({ type: "SET_LEARN_STAGE", stage });
    },
    [runToolCommand],
  );

  const setLearnActivity = useCallback(
    (activity: VirtualClassroomLearnActivity | null) => {
      void runToolCommand({ type: "SET_LEARN_ACTIVITY", activity });
    },
    [runToolCommand],
  );

  const setLearnStudentPens = useCallback(
    (enabled: boolean) => {
      void runToolCommand({ type: "SET_LEARN_STUDENT_PENS", enabled });
    },
    [runToolCommand],
  );

  const setLearnPresentation = useCallback(
    (presentation: VirtualClassroomPresentation | null) => {
      void runToolCommand({ type: "SET_LEARN_PRESENTATION", presentation });
    },
    [runToolCommand],
  );

  const verifySnapshot = useCallback(async () => {
    setSnapshotCheck("Checking saved classroom state…");
    try {
      const response = await fetch(
        `/api/virtual-classroom/${encodeURIComponent(sessionId)}/runtime/verify`,
        { cache: "no-store" },
      );
      const payload = (await response.json()) as {
        error?: string;
        stateVersion?: number;
        driftedFields?: string[];
      };
      if (!response.ok) throw new Error(payload.error ?? "Could not verify the snapshot.");
      setSnapshotCheck(
        payload.driftedFields?.length
          ? `Needs review: ${payload.driftedFields.join(", ")}`
          : `Saved state matches live classroom (v${payload.stateVersion ?? "?"})`,
      );
    } catch (verifyError) {
      setSnapshotCheck(
        verifyError instanceof Error ? verifyError.message : "Could not verify the snapshot.",
      );
    }
  }, [sessionId]);

  const isMeeting = uiMode === "meeting";
  const openClassroomPen = async () => {
    if (isMeeting) await runToolCommand({ type: "SET_UI_MODE", mode: "learn" });
    setLearnStage("whiteboard");
  };

  if (ended || status === "ended") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Session ended</h1>
        <p className="text-slate-600">This Virtual Classroom has been closed by the teacher.</p>
        <div className="flex flex-col items-stretch gap-2 sm:min-w-[240px]">
          <button
            type="button"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
            onClick={() => {
              const href = exitHref();
              clearVirtualClassroomContext();
              router.push(href);
            }}
          >
            {role === "host"
              ? classId
                ? "Back to class"
                : "Back to host"
              : "Back to class"}
          </button>
          {role === "host" && collabDiagnosticExportEnabled() && (
            <button
              type="button"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
              onClick={() => {
                const ok = exportCollabDiagnosticEvents(
                  `collab-diagnostics-${sessionId}`,
                );
                if (!ok) {
                  window.alert("No performance data recorded in this browser yet.");
                }
              }}
            >
              Export performance data
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <ClassroomRoom host={role === "host"} view={isMeeting ? "meeting" : "learn"}
      data-classroom-shell="liveblocks-compat">
      <ClassroomConnectionStatus sessionId={sessionId} role={role} />
      {busy === "tools" ? <p role="status" className="pointer-events-none fixed left-1/2 top-3 z-50 -translate-x-1/2 rounded-lg bg-white px-3 py-2 text-sm text-slate-700 shadow">Updating classroom…</p> : null}
      {error ? (
        <p className="pointer-events-auto fixed left-1/2 top-3 z-50 max-w-md -translate-x-1/2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-700 shadow-lg">
          {error}
        </p>
      ) : null}

      {role === "host" && collabDiagnosticPanelEnabled() && shadowHealth.enabled ? (
        <div className="fixed bottom-3 left-3 z-50 rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm">
          <p>Realtime pilot</p>
          <p className={shadowHealth.snapshot === "loaded" ? "text-emerald-700" : "text-rose-700"}>
            Snapshot: {shadowHealth.snapshot}{shadowHealth.snapshotVersion !== null ? ` (v${shadowHealth.snapshotVersion})` : ""}
          </p>
          <p className={shadowHealth.channel === "connected" ? "text-emerald-700" : shadowHealth.channel === "failed" ? "text-rose-700" : "text-amber-700"}>
            Private channel: {shadowHealth.channel}
          </p>
          <p className="text-slate-600">
            Presence: {shadowHealth.participants.length} · Live room: {memberEntries.length}
          </p>
          {role === "host" ? (
            <button
              type="button"
              className="mt-1 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
              onClick={() => void verifySnapshot()}
            >
              Check saved state
            </button>
          ) : null}
          {snapshotCheck ? <p className="mt-1 max-w-52 text-slate-600">{snapshotCheck}</p> : null}
        </div>
      ) : null}

      <DailyVideoDock
        sessionId={sessionId}
        userId={userId}
        isHost={role === "host"}
        sessionEnded={ended || status === "ended"}
        studyDock={studyDock}
        guestJoin={role === "host" && !classId ? { joinCode, title: roomTitle } : undefined}
        layout={isMeeting ? "stage" : "dock"}
        mobileDocumentMode={activeActivity?.kind === "document"}
        onExitToLearn={
          role === "host" ? () => setUiMode("learn") : undefined
        }
        onEnterMeeting={
          role === "host" ? () => setUiMode("meeting") : undefined
        }
        onEndSession={role === "host" ? () => void endSession() : undefined}
        endSessionBusy={busy === "end"}
        navigationBusy={busy === "tools"}
        onLeaveClassroom={leaveSession}
      />

      {!isMeeting ? (
      <div data-class-activity className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-3 pb-24 sm:p-4">
          {announcement && (
            <div className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <span className="font-bold">Announcement: </span>
              {announcement}
            </div>
          )}

          <GlobalTimerBanner role={role} timer={realtimeTimer} />

          {currentPickIds.length > 0 && (
            <div className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 px-3 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                Selected
              </p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {currentPickIds
                  .map((id) => memberEntries.find((m) => m.id === id)?.name ?? id.slice(0, 8))
                  .join(" · ")}
              </p>
            </div>
          )}

          <VirtualClassroomLearnStage
            sessionId={sessionId}
            classId={classId}
            role={role}
            userId={userId}
            displayName={displayName}
            busy={Boolean(busy)}
            learnStage={learnStage}
            learnActivity={learnActivity}
            learnPresentation={learnPresentation}
            whiteboardLive={activeActivity?.kind === "whiteboard"}
            whiteboardJoinCode={
              activeActivity?.kind === "whiteboard" ? activeActivity.joinCode : null
            }
            onSetStage={setLearnStage}
            onSetActivity={setLearnActivity}
            onSetPresentation={setLearnPresentation}
            onAnnotatePresentation={annotatePresentation}
            onLaunchWhiteboard={launchWhiteboard}
            studentPensEnabled={learnStudentPensEnabled}
            onToggleStudentPens={setLearnStudentPens}
            pensBusy={busy === "tools"}
            members={presenceAttendanceMembers?.length ? presenceAttendanceMembers : memberEntries}
            activeActivity={activeActivity ?? null}
          />

          {role === "member" && (
            <div className="shrink-0">
              <StudentSessionChrome
                userId={userId}
                members={memberEntries}
                busy={Boolean(busy)}
                onCommand={runToolCommand}
                realtimeRandomiser={realtimeRandomiser}
                realtimePoints={realtimePoints}
                realtimeStatus={realtimeStatus}
              />
            </div>
          )}
        </main>

        <VirtualClassroomLearnControls
          sessionId={sessionId}
          classId={classId}
          members={memberEntries}
          attendanceMembers={presenceAttendanceMembers}
          realtimeTimer={realtimeTimer}
          realtimeRandomiser={realtimeRandomiser}
          realtimePoints={realtimePoints}
          realtimePicker={realtimePicker}
          realtimeGroupSet={realtimeGroupSet}
          realtimeStatus={realtimeStatus}
          userId={userId}
          role={role}
          busy={Boolean(busy)}
          hasWhiteboardActivity={activeActivity?.kind === "whiteboard"}
          hasDocumentActivity={activeActivity?.kind === "document"}
          hasWordCardsActivity={activeActivity?.kind === "word_cards"}
          whiteboardLive={activeActivity?.kind === "whiteboard"}
          onCommand={runToolCommand}
          onOpenPen={() => { if (role === "host") void openClassroomPen(); }}
        />
      </div>
      ) : null}
      {role === "host" ? <div data-class-study-dock ref={setStudyDock} /> : null}
    </ClassroomRoom>
  );
}

function VirtualClassroomCompatibilityShell({ ctx }: { ctx: ClientContext }) {
  return (
    <VirtualClassroomLiveProvider>
      <VirtualClassroomRoomShell
        roomId={ctx.roomId}
        sessionId={ctx.sessionId}
        joinCode={ctx.joinCode}
        classId={ctx.classId}
        hostUserId={ctx.role === "host" ? ctx.userId : "host"}
        title="Virtual Classroom"
        displayName={ctx.displayName}
        role={ctx.role}
      >
        <VirtualClassroomSessionView
          sessionId={ctx.sessionId}
          role={ctx.role}
          userId={ctx.userId}
          displayName={ctx.displayName}
          classId={ctx.classId}
          joinCode={ctx.joinCode}
        />
      </VirtualClassroomRoomShell>
    </VirtualClassroomLiveProvider>
  );
}

function VirtualClassroomResolvedSessionShell({ ctx }: { ctx: ClientContext }) {
  const nativeRequested = ctx.standaloneNativeRealtime === true || (Boolean(ctx.classId) && classroomRealtimeNativeShellPilotEnabled());
  const [nativeAttempt, setNativeAttempt] = useState(0);
  const [nativeBootstrap, setNativeBootstrap] = useState<{
    ready: boolean;
    snapshot: ClassroomRuntimeSnapshot | null;
    failed?: boolean;
  } | null>(
    nativeRequested ? null : { ready: false, snapshot: null },
  );

  useEffect(() => {
    if (!nativeRequested) return;
    const controller = new AbortController();
    void diagnosticFetch(
      `/api/virtual-classroom/${encodeURIComponent(ctx.sessionId)}/runtime?readiness=1`,
      { cache: "no-store", signal: controller.signal },
      {
        surface: ctx.role === "host" ? "teacher" : "student",
        phase: "virtual-classroom",
        name: "classroom_bootstrap",
        detail: { sessionId: ctx.sessionId },
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Classroom recovery is unavailable.");
        const payload = (await response.json().catch(() => null)) as {
          nativeShellReady?: boolean;
          snapshot?: ClassroomRuntimeSnapshot;
        } | null;
        if (ctx.standaloneNativeRealtime && payload?.nativeShellReady !== true) throw new Error("Native classroom is unavailable.");
        setNativeBootstrap({
          ready: response.ok && payload?.nativeShellReady === true,
          snapshot: response.ok ? payload?.snapshot ?? null : null,
        });
      })
      .catch((readinessError) => {
        if (!(readinessError instanceof DOMException && readinessError.name === "AbortError")) {
          setNativeBootstrap({ ready: false, snapshot: null, failed: true });
        }
      });
    return () => controller.abort();
  }, [ctx.sessionId, ctx.standaloneNativeRealtime, nativeRequested, nativeAttempt]);

  if (nativeBootstrap?.failed) return <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-slate-700">
    <p role="alert">Couldn’t reconnect to this classroom. Retry to continue.</p>
    <button type="button" className="rounded-lg border bg-white px-4 py-2 font-bold"
      onClick={() => { setNativeBootstrap(null); setNativeAttempt(value => value + 1); }}>Retry connection</button>
  </div>;

  if (nativeRequested && nativeBootstrap === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 text-slate-700">
        Checking classroom connection…
      </div>
    );
  }

  if (nativeRequested && nativeBootstrap?.ready) {
    return (
      <VirtualClassroomNativeSessionView
        sessionId={ctx.sessionId}
        role={ctx.role}
        userId={ctx.userId}
        displayName={ctx.displayName}
        classId={ctx.classId}
        joinCode={ctx.joinCode}
        initialSnapshot={nativeBootstrap.snapshot}
      />
    );
  }

  return <VirtualClassroomCompatibilityShell ctx={ctx} />;
}

/** Ensures context still matches before rendering the selected classroom shell. */
export function VirtualClassroomSessionGate({ currentUserId }: { currentUserId?: string } = {}) {
  const router = useRouter();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [ctx, setCtx] = useState(() => null as ReturnType<typeof getVirtualClassroomContext>);

  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/virtual-classroom\/([^/]+)/i);
    const sessionIdFromPath = match?.[1] ? decodeURIComponent(match[1]) : "";
    const stored = getVirtualClassroomContext();
    if (stored?.sessionId === sessionIdFromPath && !stored.standaloneNativeRealtime && (!currentUserId || stored.userId === currentUserId)) {
      setCtx(stored);
      setBootstrapped(true);
      return;
    }
    setCtx(null); setBootstrapped(false); setRestoreError(null);
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let inFlight = false;
    let finished = false;
    const restore = async () => {
      if (controller.signal.aborted || inFlight || finished) return;
      if (!navigator.onLine) { setRestoreError("Waiting for your connection to return…"); return; }
      inFlight = true;
      try {
        const response = await diagnosticFetch(`/api/virtual-classroom/${encodeURIComponent(sessionIdFromPath)}/restore`, {
          method: "POST", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        }, { surface: path.startsWith("/teacher/") ? "teacher" : "student", phase: "virtual-classroom", name: "classroom_restore", detail: { sessionId: sessionIdFromPath } });
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          if (!canRetryDailyRequest(response.status, payload.code)) {
            finished = true;
            setRestoreError(payload.error ?? "Please sign in and rejoin this class."); setBootstrapped(true); return;
          }
          throw new Error(payload.error ?? "Classroom connection is temporarily unavailable.");
        }
        const restored = { ...payload, classId: payload.classId ?? "" } as ClientContext;
        if (restored.sessionId !== sessionIdFromPath || !restored.userId || !["host", "member"].includes(restored.role)) throw new Error("Could not restore classroom identity.");
        setVirtualClassroomContext(restored);
        finished = true;
        if (payload.landing === "waiting" && restored.role === "member") { router.replace(`/virtual-classroom/${encodeURIComponent(restored.sessionId)}/waiting`); return; }
        setCtx(restored); setBootstrapped(true); setRestoreError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRestoreError(error instanceof Error ? error.message : "Reconnecting to your classroom…");
        if (failures < DAILY_RETRY_DELAYS_MS.length) timer = setTimeout(() => void restore(), DAILY_RETRY_DELAYS_MS[failures++]);
        else setBootstrapped(true);
      } finally { inFlight = false; }
    };
    const online = () => { if (timer) clearTimeout(timer); failures = 0; void restore(); };
    window.addEventListener("online", online);
    void restore();
    return () => { controller.abort(); if (timer) clearTimeout(timer); window.removeEventListener("online", online); };
  }, [router, restoreAttempt, currentUserId]);

  if (!bootstrapped) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-100 text-slate-700">
        {restoreError ?? "Reconnecting to your classroom…"}
      </div>
    );
  }

  if (!ctx) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center">
        <p className="text-lg font-bold text-slate-900">{restoreError ?? "Join the Virtual Classroom first."}</p>
        <button type="button" onClick={() => setRestoreAttempt(value => value + 1)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">Try reconnecting</button>
        <button
          type="button"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white"
          onClick={() => router.push("/virtual-classroom/join")}
        >
          Go to join
        </button>
      </div>
    );
  }

  return <VirtualClassroomResolvedSessionShell ctx={ctx} />;
}
