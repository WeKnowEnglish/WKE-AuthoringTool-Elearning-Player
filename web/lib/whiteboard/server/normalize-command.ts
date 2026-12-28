/**
 * Map shared teacher command vocabulary → whiteboard legacy command types.
 * Legacy names pass through unchanged.
 */

import type { ReviewTaskKind } from "@/lib/whiteboard/review-task";
export type TeacherWhiteboardCommand =
  | { type: "OPEN_BOARDS" }
  | { type: "LOCK_BOARDS" }
  | { type: "COLLECT_ALL" }
  | { type: "START_TIMER"; durationMs: number }
  | { type: "PAUSE_TIMER" }
  | { type: "RESUME_TIMER" }
  | { type: "ADD_TIME"; milliseconds: number }
  | { type: "RESET_TIMER"; durationMs: number }
  | { type: "RETURN_BOARD"; boardId: string; feedback?: string }
  | { type: "CLEAR_BOARD"; boardId: string }
  | {
      type: "DISPLAY_BOARD";
      boardId: string;
      anonymous: boolean;
      taskKind?: ReviewTaskKind;
      prompt?: string;
    }
  | { type: "CLEAR_DISPLAY" }
  | { type: "SET_MODE"; mode: "individual" | "group" | "teacher_demo" }
  | { type: "ASSIGN_GROUPS"; groups: { id: string; name: string; memberIds: string[] }[] }
  | { type: "END_ROUND" }
  | { type: "ENTER_REVIEW" }
  | {
      type: "SET_BACKGROUND";
      assetId: string | null;
      url: string | null;
      fit?: "contain" | "cover";
      opacity?: number;
    }
  | { type: "SET_BOARD_HINT"; boardId: string; message: string }
  | { type: "CLEAR_BOARD_HINT"; boardId: string }
  | { type: "AWARD_STUDENT"; studentId: string; rewardType: string }
  | {
      type: "COMPARE_BOARDS";
      boardIds: string[];
      anonymous: boolean;
      taskKind?: ReviewTaskKind;
      prompt?: string;
    }
  | { type: "CLEAR_COMPARE" }
  | { type: "SET_REVIEW_TASK"; taskKind: ReviewTaskKind; prompt?: string }
  | { type: "REVEAL_RESULTS" }
  | { type: "DUPLICATE_ROUND" }
  | { type: "SET_GROUP_SUBMIT_POLICY"; policy: "any_member" | "leader_only" | "everyone_ready" }
  | { type: "SET_GROUP_LEADER"; groupId: string; leaderId: string }
  | { type: "REVISE" };


/** Incoming commands may use shared names (OPEN, COLLECT, …) or legacy names. */
export type IncomingTeacherWhiteboardCommand =
  | TeacherWhiteboardCommand
  | { type: "OPEN" }
  | { type: "COLLECT" }
  | { type: "COMPLETE" }
  | { type: "CLEAR_SHOW" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | {
      type: "SHOW";
      boardId: string;
      anonymous: boolean;
      taskKind?: ReviewTaskKind;
      prompt?: string;
    }
  | {
      type: "COMPARE";
      boardIds: string[];
      anonymous: boolean;
      taskKind?: ReviewTaskKind;
      prompt?: string;
    }
  | {
      type: "RETURN";
      boardId: string;
      feedback?: string;
      note?: string;
    }
  | { type: "REVEAL_RESULTS" }
  | { type: "REVISE" };

export function normalizeTeacherWhiteboardCommand(
  raw: IncomingTeacherWhiteboardCommand,
): TeacherWhiteboardCommand {
  switch (raw.type) {
    case "OPEN":
      return { type: "OPEN_BOARDS" };
    case "COLLECT":
      return { type: "COLLECT_ALL" };
    case "COMPLETE":
      return { type: "END_ROUND" };
    case "CLEAR_SHOW":
      return { type: "CLEAR_DISPLAY" };
    case "PAUSE":
      return { type: "PAUSE_TIMER" };
    case "RESUME":
      return { type: "RESUME_TIMER" };
    case "SHOW":
      return {
        type: "DISPLAY_BOARD",
        boardId: raw.boardId,
        anonymous: raw.anonymous,
        taskKind: raw.taskKind,
        prompt: raw.prompt,
      };
    case "COMPARE":
      return {
        type: "COMPARE_BOARDS",
        boardIds: raw.boardIds,
        anonymous: raw.anonymous,
        taskKind: raw.taskKind,
        prompt: raw.prompt,
      };
    case "RETURN":
      return {
        type: "RETURN_BOARD",
        boardId: raw.boardId,
        feedback: raw.feedback ?? raw.note,
      };
    default:
      return raw;
  }
}
