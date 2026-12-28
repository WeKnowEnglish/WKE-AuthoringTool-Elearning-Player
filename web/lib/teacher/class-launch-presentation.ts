import type { ClassLiveState } from "@/lib/class-schedule/live-state-types";

export type ClassLaunchAction = { action: "resume" | "live" | "early" | "extra" | "retry"; label: string };
export type ClassLaunchPresentation = { label: string; primary?: ClassLaunchAction; secondary?: ClassLaunchAction; active: boolean };

export function classLaunchPresentation(state: ClassLiveState | null, checkError = false, archived = false): ClassLaunchPresentation {
  if (archived) return { label: "Archived class", active: false };
  if (checkError) return { label: "Classroom status unavailable", primary: { action: "retry", label: "Retry status" }, active: false };
  if (!state) return { label: "Checking classroom status…", active: false };
  const hasRoom = Boolean(state.sessionId && state.classPhase !== "ended");
  if (hasRoom) {
    if (!state.canTeacherJoinVideo) {
      return { label: "Room status unavailable", primary: { action: "retry", label: "Retry status" }, active: true };
    }
    if (state.classPhase === "live" || state.phase === "live") {
      return { label: state.kind === "extra" ? "Temporary class live" : "Class live", primary: { action: "resume", label: "Resume class" }, active: true };
    }
    const prep = state.classPhase === "prep";
    return {
      label: prep ? "Teacher preparation" : state.canStudentEnterWaiting ? "Waiting room open" : "Room available",
      primary: { action: "resume", label: prep ? "Resume preparation" : "Resume class" },
      ...(state.canTeacherStartNow && state.kind === "scheduled" ? { secondary: { action: "live", label: "Start class for students" } as const } : {}),
      active: true,
    };
  }
  if (state.kind === "scheduled" && state.canTeacherStartNow && state.phase !== "ended") {
    return {
      label: state.phase === "live" ? "Scheduled start available" : state.phase === "waiting" ? "Scheduled waiting window" : "Class scheduled",
      primary: { action: "live", label: "Start class for students" },
      ...(state.canTeacherOpenEarly ? { secondary: { action: "early", label: state.phase === "waiting" ? "Open waiting room" : "Prepare room" } as const } : {}),
      active: false,
    };
  }
  return {
    label: state.phase === "idle" ? "Scheduled – not open yet" : state.phase === "ended" ? "Occurrence ended" : "No upcoming slot",
    primary: { action: "extra", label: "Start unscheduled class" },
    active: false,
  };
}
