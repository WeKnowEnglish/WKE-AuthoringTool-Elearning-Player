import type { DicePreset } from "@/lib/virtual-classroom/tools/dice";
import type { GroupSizeMode } from "@/lib/virtual-classroom/tools/groups";
import type { PickerMode } from "@/lib/virtual-classroom/tools/picker";
import type { AwardLabel } from "@/lib/virtual-classroom/tools/points";
import type { ClassroomStatusKind } from "@/lib/virtual-classroom/tools/status";
import type { GlobalTimerMode } from "@/lib/virtual-classroom/tools/timer";
import type { VirtualClassroomPresentation } from "@/lib/virtual-classroom/presentation";

export type VcToolCommand =
  | { type: "SYNC_ROSTER"; includeTeacher?: boolean }
  | { type: "SET_PICKER_MODE"; mode: PickerMode }
  | { type: "PICK"; count?: number }
  | { type: "RESET_PICKER_CYCLE" }
  | { type: "SET_PICKER_EXCLUDED"; excludedStudentIds: string[] }
  | {
      type: "GENERATE_GROUPS";
      sizeMode: GroupSizeMode;
      targetGroupCount?: number | null;
    }
  | { type: "SHUFFLE_GROUPS" }
  | { type: "SAVE_GROUPS" }
  | { type: "RESTORE_GROUPS" }
  | { type: "MOVE_STUDENT"; studentId: string; toGroupId: string }
  | { type: "RENAME_GROUP"; groupId: string; name: string }
  | { type: "SET_GROUP_LEADER"; groupId: string; leaderId: string }
  | { type: "TOGGLE_GROUP_LOCK"; groupId: string }
  | { type: "SEND_GROUPS_TO_WHITEBOARD" }
  | { type: "SEND_GROUPS_TO_DOCUMENT" }
  | { type: "SEND_GROUPS_TO_WORD_CARDS" }
  | { type: "SET_TIMER_MODE"; mode: GlobalTimerMode }
  | { type: "START_TIMER"; durationMs?: number; requestedAt?: number }
  | { type: "PAUSE_TIMER"; requestedAt?: number }
  | { type: "RESUME_TIMER"; requestedAt?: number }
  | { type: "ADD_TIMER_MS"; milliseconds: number }
  | { type: "RESET_TIMER"; durationMs?: number }
  | { type: "SET_TIMER_VISIBLE"; visibleToStudents: boolean }
  | {
      type: "CONFIGURE_DICE";
      preset?: DicePreset;
      sides?: number;
      diceCount?: number;
      labels?: string[];
      visibility?: "class" | "teacher";
      locked?: boolean;
    }
  | { type: "ROLL_DICE"; seed?: number }
  | { type: "CLEAR_DICE" }
  | {
      type: "AWARD_POINTS";
      studentId: string;
      delta: number;
      label?: AwardLabel;
    }
  | { type: "UNDO_AWARD" }
  | { type: "RESET_POINTS" }
  | { type: "SET_LEADERBOARD_VISIBLE"; showLeaderboard: boolean }
  | { type: "SET_OWN_STATUS"; status: ClassroomStatusKind; studentId: string }
  | { type: "CLEAR_STATUSES" }
  | { type: "SET_FREEZE"; frozen: boolean }
  | { type: "SET_ANNOUNCEMENT"; message: string | null }
  | { type: "SET_UI_MODE"; mode: "meeting" | "learn" }
  | { type: "SET_LEARN_STAGE"; stage: "whiteboard" | "activity" | "presentation" }
  | {
      type: "SET_LEARN_ACTIVITY";
      activity: {
        activityId: string;
        format: string;
        title: string;
        playPath: string;
      } | null;
    }
  | { type: "SET_LEARN_PRESENTATION"; presentation: VirtualClassroomPresentation | null }
  | { type: "SET_LEARN_STUDENT_PENS"; enabled: boolean };

/** Commands students may issue for themselves. */
export const VC_MEMBER_TOOL_TYPES = new Set<VcToolCommand["type"]>(["SET_OWN_STATUS"]);
