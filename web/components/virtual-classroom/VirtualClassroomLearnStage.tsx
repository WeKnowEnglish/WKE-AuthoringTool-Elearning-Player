"use client";

import dynamic from "next/dynamic";
import { useRoomResource } from "@/lib/classroom-resources/client";
import { useClassroomTeaching } from './ClassroomTeachingContext';
import { ClassroomActivityChooser, ClassroomActivityTrigger } from "./ClassroomActivityChooser";
import { RoomResourceStage } from "@/components/classroom-resources/RoomResourceStage";

import { legacyLiveToolsDisabled } from "@/lib/virtual-classroom/legacy-live-tools";
import { useEffect, useState } from "react";
import type { ActiveActivityRef } from "@/lib/activity-runtime/active-activity-routing";
import type { ClassLesson } from "@/lib/class-lessons/types";
import { playPathForStudioActivity } from "@/lib/studio-activities/paths";
import type { StudioActivityFormat } from "@/lib/studio-activities/types";
import type {
  VirtualClassroomLearnActivity,
  VirtualClassroomLearnStage,
} from "@/lib/virtual-classroom/runtime-contract";
import { useClassroomInk } from "@/lib/virtual-classroom/client/use-classroom-ink";
import { ClassroomLearnBoard } from "./ClassroomLearnBoard";
import type { VirtualClassroomPresentation } from "@/lib/virtual-classroom/presentation";

// Load learning tools only when their view is opened; keep video entry light.
const VirtualClassroomActivityEmbed = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomActivityEmbed").then((module) => module.VirtualClassroomActivityEmbed),
  { ssr: false, loading: () => <ToolLoading /> },
);

const VirtualClassroomPresentationStage = dynamic(
  () => import("@/components/virtual-classroom/VirtualClassroomPresentationStage").then((module) => module.VirtualClassroomPresentationStage),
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
  onSetStage: (stage: VirtualClassroomLearnStage) => void;
  onSetActivity: (activity: VirtualClassroomLearnActivity | null) => void;
  onSetPresentation: (presentation: VirtualClassroomPresentation | null) => void;
  isolatedDocumentProvider?: boolean;
  members: Array<{ id: string; name: string; role: string }>;
  activeActivity: ActiveActivityRef | null;
};

export function VirtualClassroomLearnStage({
  sessionId,
  classId,
  role,
  busy,
  learnStage,
  learnActivity,
  learnPresentation,
  onSetStage,
  onSetActivity,
  onSetPresentation,
  isolatedDocumentProvider = false,
  activeActivity,
}: Props) {
  const isHost = role === "host";
  const legacyReadOnly = isolatedDocumentProvider || legacyLiveToolsDisabled();
  const nativeActivity = useRoomResource(sessionId, true);
  const showDefaultBoard = learnStage === "whiteboard" || (learnStage === "activity" && !learnActivity && activeActivity?.kind !== "document");
  const teaching = useClassroomTeaching();
  const persistedInk = useClassroomInk(teaching?.available ? undefined : sessionId, showDefaultBoard && !nativeActivity.room.resource_id);
  const classInk = teaching?.available ? { ...teaching.controller, supported: true } : persistedInk;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [boundSteps, setBoundSteps] = useState<VirtualClassroomLearnActivity[]>([]);
  const [bank, setBank] = useState<BankItem[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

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
    setPickerOpen(false);
  };

  const chooseWhiteboard = () => {
    setPickerOpen(false);
    onSetStage("whiteboard");
  };
  const chooseAdditionalTool = (tool: "presentation" | "resume-writing") => {
    setPickerOpen(false);
    onSetStage(tool === "presentation" ? "presentation" : "activity");
  };
  const moreButton = "block min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50";

  return (
    <RoomResourceStage id={nativeActivity.room.resource_id} roomId={sessionId} host={isHost} slideIndex={nativeActivity.room.slide_index} slideId={nativeActivity.room.slide_id} slideContentRevision={nativeActivity.room.slide_content_revision}
      onSlide={(index, targetId) => nativeActivity.slide(nativeActivity.room.resource_id!, index, targetId)}
      onClose={async () => { await nativeActivity.select(null); openPicker(); }}>
    <section className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="min-h-0 flex-1">
        {learnStage === "activity" && legacyReadOnly && activeActivity && ["document","word_cards","whiteboard"].includes(activeActivity.kind ?? "") && (activeActivity.roundId || activeActivity.joinCode) ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 rounded-xl border bg-white p-4 text-center text-slate-800">
            <p className="font-bold">This older activity is read-only.</p>
            <a className="underline font-semibold" target="_blank" rel="noreferrer" href={activeActivity.kind === "document" ? `/document/${encodeURIComponent((activeActivity.roundId ?? activeActivity.joinCode)!)}` : activeActivity.kind === "word_cards" ? `/word-cards/${encodeURIComponent(activeActivity.joinCode ?? activeActivity.roundId!)}` : `/whiteboard/${encodeURIComponent(activeActivity.joinCode ?? activeActivity.roundId!)}`}>View saved work</a>
            <p>Choose a shared document, whiteboard, or vocabulary activity to continue.</p>
          </div>
        ) : learnStage === "activity" && activeActivity?.kind === "document" && (activeActivity.roundId || activeActivity.joinCode) ? (
          <div className="h-full overflow-y-auto rounded-xl border border-sky-200 bg-white">
            <VirtualClassroomDocumentEmbed key={activeActivity.roundId ?? activeActivity.joinCode}
              roundId={(activeActivity.roundId ?? activeActivity.joinCode)!}
              isolatedLiveblocksProvider={isolatedDocumentProvider} />
          </div>
        ) : showDefaultBoard && classInk.supported ? (
          <ClassroomLearnBoard controller={classInk} host={isHost} />
        ) : learnStage === "presentation" ? (
          <VirtualClassroomPresentationStage
            key={learnPresentation ? `${learnPresentation.kind}:${learnPresentation.url}` : "empty"}
            role={role}
            presentation={learnPresentation}
            busy={busy}
            onPresent={onSetPresentation}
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
                ? "Choose an activity to begin, or return to the whiteboard."
                : "Waiting for the teacher to open an activity."}
            </p>
          </div>
        )}
      </div>
      {isHost ? <div className="flex shrink-0 justify-center border-t border-slate-200 bg-slate-50/80 p-1" data-classroom-activity-controls>
        <ClassroomActivityTrigger disabled={busy} onClick={openPicker} />
      </div> : null}
      {isHost && pickerOpen ? <ClassroomActivityChooser roomId={sessionId} disabled={busy}
        onClose={() => setPickerOpen(false)} onWhiteboard={chooseWhiteboard}
        onSelectResource={async id => {
          await nativeActivity.select(id);
          onSetStage("activity");
          setPickerOpen(false);
        }}
        moreTools={<>
          <button type="button" className={moreButton} disabled={busy} onClick={() => chooseAdditionalTool("presentation")}>Present an image or PDF</button>
          {!legacyReadOnly && activeActivity?.kind === "document" ? <button type="button" className={moreButton} disabled={busy} onClick={() => chooseAdditionalTool("resume-writing")}>Resume existing writing task</button> : null}
          <a href="/teacher/activity-builder/tracks" target="_blank" rel="noreferrer" className={moreButton}>Start new track</a>
        </>}>
        <div className="space-y-3">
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
      </ClassroomActivityChooser> : null}
    </section>
    </RoomResourceStage>
  );
}
