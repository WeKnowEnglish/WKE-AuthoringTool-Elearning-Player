"use client";

import dynamic from "next/dynamic";
import { useRoomResource } from "@/lib/classroom-resources/client";
import { ResourcePicker } from "@/components/classroom-resources/ResourcePicker";
import { RoomResourceStage } from "@/components/classroom-resources/RoomResourceStage";

import { useEffect, useState } from "react";
import type { ActiveActivityRef } from "@/lib/activity-runtime/active-activity-routing";
import type { ClassLesson } from "@/lib/class-lessons/types";
import { playPathForStudioActivity } from "@/lib/studio-activities/paths";
import type { StudioActivityFormat } from "@/lib/studio-activities/types";
import type {
  VirtualClassroomLearnActivity,
  VirtualClassroomLearnStage,
} from "@/lib/virtual-classroom/liveblocks/initial-storage";
import { useClassroomInk } from "@/lib/virtual-classroom/client/use-classroom-ink";
import { ClassroomLearnBoard } from "./ClassroomLearnBoard";
import type { WhiteboardSessionContext } from "@/lib/whiteboard/liveblocks/identity";
import type { VirtualClassroomPresentation } from "@/lib/virtual-classroom/presentation";

// Load learning tools only when their view is opened; keep video entry light.
const VirtualClassroomActivityEmbed = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomActivityEmbed").then((module) => module.VirtualClassroomActivityEmbed),
  { ssr: false, loading: () => <ToolLoading /> },
);

const VirtualClassroomWhiteboardEmbed = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomWhiteboardEmbed").then((module) => module.VirtualClassroomWhiteboardEmbed),
  { ssr: false, loading: () => <ToolLoading /> },
);

const VirtualClassroomPresentationStage = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomPresentationStage").then((module) => module.VirtualClassroomPresentationStage),
  { ssr: false, loading: () => <ToolLoading /> },
);

const SecretRolesLaunchPanel = dynamic(
  () => import("@/components/secret-roles/SecretRolesLaunchPanel").then((module) => module.SecretRolesLaunchPanel),
  { ssr: false, loading: () => <ToolLoading /> },
);

const SecretRolesSessionView = dynamic(
  () => import("@/components/secret-roles/SecretRolesSessionView").then((module) => module.SecretRolesSessionView),
  { ssr: false, loading: () => <ToolLoading /> },
);

const SharedDocumentLaunchPanel = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomDocumentEmbed").then((module) => module.SharedDocumentLaunchPanel),
  { ssr: false, loading: () => <ToolLoading /> },
);

const VirtualClassroomDocumentEmbed = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomDocumentEmbed").then((module) => module.VirtualClassroomDocumentEmbed),
  { ssr: false, loading: () => <ToolLoading /> },
);

function ToolLoading() {
  return <p role="status" className="p-4 text-sm text-slate-600">Opening learning tool…</p>;
}

type BankItem = {
  id: string;
  title: string;
  format: StudioActivityFormat;
  playPath: string;
};

type Props = {
  sessionId: string;
  classId: string;
  role: "host" | "member";
  userId: string;
  displayName: string;
  busy: boolean;
  learnStage: VirtualClassroomLearnStage;
  learnActivity: VirtualClassroomLearnActivity | null;
  learnPresentation: VirtualClassroomPresentation | null;
  whiteboardLive: boolean;
  whiteboardJoinCode: string | null;
  onSetStage: (stage: VirtualClassroomLearnStage) => void;
  onSetActivity: (activity: VirtualClassroomLearnActivity | null) => void;
  onSetPresentation: (presentation: VirtualClassroomPresentation | null) => void;
  onAnnotatePresentation: () => void;
  onLaunchWhiteboard: () => Promise<WhiteboardSessionContext | null>;
  studentPensEnabled: boolean;
  onToggleStudentPens: (enabled: boolean) => void;
  pensBusy?: boolean;
  isolatedWhiteboardProvider?: boolean;
  members: Array<{ id: string; name: string; role: string }>;
  activeActivity: ActiveActivityRef | null;
};

export function VirtualClassroomLearnStage({
  sessionId,
  classId,
  role,
  userId,
  displayName,
  busy,
  learnStage,
  learnActivity,
  learnPresentation,
  whiteboardLive,
  whiteboardJoinCode,
  onSetStage,
  onSetActivity,
  onSetPresentation,
  onAnnotatePresentation,
  onLaunchWhiteboard,
  studentPensEnabled,
  onToggleStudentPens,
  pensBusy = false,
  isolatedWhiteboardProvider = false,
  members,
  activeActivity,
}: Props) {
  const isHost = role === "host";
  const nativeActivity = useRoomResource(sessionId, true);
  const [nativePicker, setNativePicker] = useState(false);
  const showDefaultBoard = !whiteboardLive && (learnStage === "whiteboard" ||
    (learnStage === "activity" && !learnActivity && !activeActivity?.kind));
  const classInk = useClassroomInk(sessionId, showDefaultBoard && !nativeActivity.room.resource_id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [boundSteps, setBoundSteps] = useState<VirtualClassroomLearnActivity[]>([]);
  const [bank, setBank] = useState<BankItem[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [secretRolesLaunchOpen, setSecretRolesLaunchOpen] = useState(false);
  const [documentLaunchOpen, setDocumentLaunchOpen] = useState(false);
  const [launchedSecretRoundId, setLaunchedSecretRoundId] = useState<string | null>(null);
  const secretRolesRoundId =
    activeActivity?.kind === "secret_roles"
      ? activeActivity.roundId ?? activeActivity.joinCode
      : launchedSecretRoundId;
  const secretRoleStudents = members
    .filter((member) => member.role !== "host")
    .map((member) => ({ id: member.id, displayName: member.name }));

  useEffect(() => {
    if (!isHost || !classId) return;
    let cancelled = false;
    void fetch(`/api/virtual-classroom/${sessionId}/lesson`)
      .then(async (res) => {
        const payload = (await res.json()) as {
          lesson?: ClassLesson | null;
        };
        if (!res.ok || cancelled) return;
        const steps = (payload.lesson?.steps ?? [])
          .filter((step) => step.kind === "studio_activity")
          .map((step) => {
            const config = step.config as {
              activityId?: string;
              activityTitle?: string;
              format?: string;
              playPath?: string;
            };
            if (!config.activityId || !config.playPath) return null;
            return {
              activityId: config.activityId,
              format: config.format || "learning_track",
              title: config.activityTitle || step.title,
              playPath: config.playPath,
            } satisfies VirtualClassroomLearnActivity;
          })
          .filter(Boolean) as VirtualClassroomLearnActivity[];
        setBoundSteps(steps);
      })
      .catch(() => {
        if (!cancelled) setBoundSteps([]);
      });
    return () => {
      cancelled = true;
    };
  }, [classId, isHost, sessionId]);

  useEffect(() => {
    if (!isHost || !pickerOpen) return;
    let cancelled = false;
    void fetch("/api/studio/activities?limit=40", { credentials: "include" })
      .then(async (res) => {
        const payload = (await res.json()) as {
          error?: string;
          activities?: BankItem[];
        };
        if (!res.ok) throw new Error(payload.error ?? "Could not load Activity Bank.");
        if (!cancelled) setBank(payload.activities ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setBankError(err instanceof Error ? err.message : "Could not load bank.");
          setBank([]);
        }
      })
      .finally(() => {
        if (!cancelled) setBankLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isHost, pickerOpen]);

  const openPicker = () => {
    setBankLoading(true);
    setBankError(null);
    setPickerOpen(true);
  };

  const selectActivity = (activity: VirtualClassroomLearnActivity) => {
    onSetActivity(activity);
    setSecretRolesLaunchOpen(false);
    setLaunchedSecretRoundId(null);
    setPickerOpen(false);
    setDocumentLaunchOpen(false);
  };

  return (
    <RoomResourceStage id={nativeActivity.room.resource_id} roomId={sessionId} host={isHost} slideIndex={nativeActivity.room.slide_index}
      onSlide={index => nativeActivity.slide(nativeActivity.room.resource_id!, index)}
      onClose={async () => { await nativeActivity.select(null); setNativePicker(true); }}>
    <section className="flex min-h-0 flex-1 flex-col gap-3">
      {isHost ? <div className="shrink-0">
        <button type="button" className="min-h-10 rounded-lg border border-teal-200 bg-teal-50 px-3 text-sm font-semibold text-teal-950" onClick={() => setNativePicker(!nativePicker)}>{nativePicker ? "Close activity choices" : "Documents & presentations"}</button>
        {nativePicker ? <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3"><ResourcePicker roomId={sessionId} disabled={busy} onSelect={async id => { await nativeActivity.select(id); onSetStage("activity"); setNativePicker(false); }} /></div> : null}
      </div> : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
          role="tablist"
          aria-label="Learn stage"
        >
          {(
            [
              { id: "whiteboard" as const, label: "Whiteboard" },
              { id: "activity" as const, label: "Activity" },
              { id: "presentation" as const, label: "Present" },
            ] as const
          ).map((tab) => {
            const active = learnStage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={!isHost || busy}
                onClick={() => {
                  if (isHost) onSetStage(tab.id);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : isHost
                      ? "text-slate-700 hover:bg-slate-100"
                      : "cursor-default text-slate-500"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {isHost ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy}
              onClick={() => {
                setPickerOpen(false);
                setSecretRolesLaunchOpen(false);
                setLaunchedSecretRoundId(null);
                setDocumentLaunchOpen(activeActivity?.kind !== "document");
                onSetStage("activity");
              }}
              className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50">
              Writing task &amp; collection
            </button>
            {learnStage === "activity" && <>
            <button
              type="button"
              onClick={() => {
                if (pickerOpen) setPickerOpen(false);
                else openPicker();
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {pickerOpen ? "Close picker" : learnActivity ? "Change activity" : "Pick activity"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setDocumentLaunchOpen(false);
                setSecretRolesLaunchOpen((value) => !value);
              }}
              className="rounded-lg border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-900 hover:bg-violet-100"
            >
              {secretRolesLaunchOpen ? "Close Secret Roles" : "Start Secret Roles"}
            </button>
            <a
              href="/teacher/activity-builder/tracks"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100"
            >
              Start new track
            </a>
            </>}
          </div>
        ) : null}
      </div>

      {isHost && learnStage === "activity" && pickerOpen ? (
        <div className="max-h-56 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {boundSteps.length > 0 ? (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Prepared for today
              </p>
              <ul className="mt-1 space-y-1">
                {boundSteps.map((step) => (
                  <li key={step.activityId}>
                    <button
                      type="button"
                      onClick={() => selectActivity(step)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-teal-50"
                    >
                      <span className="truncate font-semibold text-slate-900">{step.title}</span>
                      <span className="shrink-0 text-[10px] font-bold uppercase text-teal-800">
                        {step.format.replace(/_/g, " ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              No studio activities on today’s bound lesson. Pick from your bank or start a new
              track.
            </p>
          )}

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Activity Bank
            </p>
            {bankLoading ? (
              <p className="mt-1 text-xs text-slate-500">Loading…</p>
            ) : bankError ? (
              <p className="mt-1 text-xs text-red-600">{bankError}</p>
            ) : bank.length === 0 ? (
              <p className="mt-1 text-xs text-slate-500">No bank activities yet.</p>
            ) : (
              <ul className="mt-1 space-y-1">
                {bank.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        selectActivity({
                          activityId: item.id,
                          format: item.format,
                          title: item.title,
                          playPath:
                            item.playPath ||
                            playPathForStudioActivity(item.format, item.id),
                        })
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="truncate font-semibold text-slate-900">{item.title}</span>
                      <span className="shrink-0 text-[10px] font-bold uppercase text-slate-500">
                        {item.format.replace(/_/g, " ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1">
        {learnStage === "activity" && activeActivity?.kind === "document" && (activeActivity.roundId || activeActivity.joinCode) ? (
          <div className="h-full overflow-y-auto rounded-xl border border-sky-200 bg-white">
            <VirtualClassroomDocumentEmbed key={activeActivity.roundId ?? activeActivity.joinCode}
              roundId={(activeActivity.roundId ?? activeActivity.joinCode)!}
              isolatedLiveblocksProvider={isolatedWhiteboardProvider} />
          </div>
        ) : learnStage === "activity" && isHost && documentLaunchOpen ? (
          <div className="h-full overflow-y-auto">
            <SharedDocumentLaunchPanel sessionId={sessionId} onLaunched={() => setDocumentLaunchOpen(false)} />
          </div>
        ) : learnStage === "activity" && secretRolesRoundId ? (
          <SecretRolesSessionView
            roundId={secretRolesRoundId}
            role={role}
            liveStudents={secretRoleStudents}
          />
        ) : learnStage === "activity" && isHost && secretRolesLaunchOpen ? (
          <div className="h-full overflow-y-auto">
            <SecretRolesLaunchPanel
              sessionId={sessionId}
              students={secretRoleStudents}
              onLaunched={(roundId) => {
                setLaunchedSecretRoundId(roundId);
                setSecretRolesLaunchOpen(false);
              }}
            />
          </div>
        ) : showDefaultBoard && classInk.supported ? (
          <ClassroomLearnBoard controller={classInk} host={isHost} />
        ) : learnStage === "whiteboard" ? (
          <VirtualClassroomWhiteboardEmbed
            sessionId={sessionId}
            role={role}
            userId={userId}
            displayName={displayName}
            classId={classId}
            whiteboardLive={whiteboardLive}
            joinCode={whiteboardJoinCode}
            busy={busy}
            onLaunch={onLaunchWhiteboard}
            studentPensEnabled={studentPensEnabled}
            onToggleStudentPens={onToggleStudentPens}
            pensBusy={pensBusy}
            isolatedLiveblocksProvider={isolatedWhiteboardProvider}
          />
        ) : learnStage === "presentation" ? (
          <VirtualClassroomPresentationStage
            key={learnPresentation ? `${learnPresentation.kind}:${learnPresentation.url}` : "empty"}
            role={role}
            presentation={learnPresentation}
            busy={busy}
            onPresent={onSetPresentation}
            onAnnotateImage={onAnnotatePresentation}
          />
        ) : learnActivity ? (
          <VirtualClassroomActivityEmbed
            sessionId={sessionId}
            learnActivity={learnActivity}
            fitToStage={Boolean(classId)}
          />
        ) : (
          <div className="flex h-full min-h-[18rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-violet-300 bg-violet-50/40 px-4 text-center">
            <p className="text-base font-bold text-slate-900">Activity stage</p>
            <p className="max-w-sm text-sm text-slate-600">
              {isHost
                ? "Pick a prepared lesson activity, choose from your bank, or start a new track."
                : "Waiting for the teacher to open an activity."}
            </p>
            {isHost ? (
              <button
                type="button"
                onClick={openPicker}
                className="rounded-lg bg-violet-800 px-4 py-2 text-sm font-bold text-white hover:bg-violet-700"
              >
                Pick activity
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
    </RoomResourceStage>
  );
}
