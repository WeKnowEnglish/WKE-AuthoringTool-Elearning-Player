import { LiveMap, LiveObject } from "@liveblocks/client";
import { createEmptyRandomiser } from "@/lib/virtual-classroom/tools/dice";
import { createEmptyGroupSet } from "@/lib/virtual-classroom/tools/groups";
import { createEmptyPickerState } from "@/lib/virtual-classroom/tools/picker";
import { createEmptySessionPoints } from "@/lib/virtual-classroom/tools/points";
import { createEmptyClassroomStatus } from "@/lib/virtual-classroom/tools/status";
import { createIdleGlobalTimer } from "@/lib/virtual-classroom/tools/timer";

import type { VirtualClassroomRuntimeFields, VirtualClassroomMemberFields } from "@/lib/virtual-classroom/runtime-contract";
export * from "@/lib/virtual-classroom/runtime-contract";

export function createVirtualClassroomInitialStorage(input: {
  sessionId: string;
  joinCode: string;
  classId: string;
  hostUserId: string;
  title: string;
}) {
  const runtime = new LiveObject<VirtualClassroomRuntimeFields>({
    sessionId: input.sessionId,
    joinCode: input.joinCode,
    classId: input.classId,
    hostUserId: input.hostUserId,
    title: input.title,
    status: "active",
    uiMode: "meeting",
    learnStage: "whiteboard",
    learnActivity: null,
    learnPresentation: null,
    learnStudentPensEnabled: false,
    activeActivity: {
      kind: null,
      joinCode: null,
      label: null,
      roundId: null,
      roomId: null,
    },
    announcement: null,
    endedAt: null,
    picker: createEmptyPickerState([]),
    groupSet: createEmptyGroupSet(),
    timer: createIdleGlobalTimer(60_000),
    randomiser: createEmptyRandomiser(),
    points: createEmptySessionPoints(),
    classroomStatus: createEmptyClassroomStatus(),
  });

  return {
    runtime,
    members: new LiveMap<string, LiveObject<VirtualClassroomMemberFields>>(),
  };
}
