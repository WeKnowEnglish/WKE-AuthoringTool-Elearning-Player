import { Timer, Dice5, UserRoundCheck, UsersRound, PenLine, Award, MessageCircle, ListChecks } from "lucide-react";
import type { ToolkitToolId } from "@/lib/classroom-tools/toolkit-store";

export const localTools = [
  { id:"timer", label:"Timer", detail:"Countdown, stopwatch and timed tasks", icon:Timer },
  { id:"picker", label:"Student picker", detail:"Fair turns, one or two at a time", icon:UserRoundCheck },
  { id:"groups", label:"Group maker", detail:"Make pairs and teams from your list", icon:UsersRound },
  { id:"dice", label:"Dice", detail:"Numbers or word prompts for activities", icon:Dice5 },
  { id:"board", label:"Scratch board", detail:"Sketch quickly or share your screen", icon:PenLine },
] as const satisfies readonly { id:ToolkitToolId; label:string; detail:string; icon:typeof Timer }[];

export const liveOnlyTools = [
  { id:"points", label:"Session points", detail:"Award participation points to learners", icon:Award },
  { id:"status", label:"Status & announcements", detail:"See ready/help signals and send a message", icon:MessageCircle },
  { id:"attendance", label:"Attendance", detail:"See who is actually in the room", icon:ListChecks },
] as const;

/** Same names and glyphs in the teacher desk and native room. Scope is expressed
 * by the adapter/UI, never by a client-side permission grant. */
export const nativeTools = [
  localTools[1], localTools[2], localTools[0], localTools[3],
  liveOnlyTools[0], liveOnlyTools[1],
] as const;
