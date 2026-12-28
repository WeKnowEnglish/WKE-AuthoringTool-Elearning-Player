import { describe, expect, it } from "vitest";
import { classLaunchPresentation } from "./class-launch-presentation";
import type { ClassLiveState } from "@/lib/class-schedule/live-state-types";
const state = (override: Partial<ClassLiveState> = {}): ClassLiveState => ({
  phase: "none", kind: null, occurrenceStartsAt: null, occurrenceEndsAt: null, occurrenceLabel: null, meetingSlotId: null,
  sessionId: null, joinCode: null, sessionTitle: null, classPhase: null,
  canStudentEnterWaiting: false, canStudentEnterLive: false, canTeacherOpenEarly: false, canTeacherJoinVideo: false, canTeacherStartNow: false,
  autoLiveAt: null, waitingOpensAt: null, ...override,
});
describe("class hub teacher launch display", () => {
  it("never offers a start before authoritative status or after an error or archive", () => {
    expect(classLaunchPresentation(null)).toEqual({ label: "Checking classroom status…", active: false });
    expect(classLaunchPresentation(state({ canTeacherStartNow: true }), true).primary?.action).toBe("retry");
    expect(classLaunchPresentation(state({ sessionId: "vcs_existing", canTeacherJoinVideo: true }), false, true).primary).toBeUndefined();
  });
  it("labels explicit unscheduled rather than calling the scheduled endpoint without an eligible slot", () => {
    expect(classLaunchPresentation(state()).primary?.action).toBe("extra");
    expect(classLaunchPresentation(state({ kind: "scheduled", phase: "idle" })).primary?.action).toBe("extra");
    expect(classLaunchPresentation(state({ kind: "scheduled", phase: "ended" })).primary?.action).toBe("extra");
  });
  it("offers scheduled start/early preparation only from server flags, including waiting mode", () => {
    const early = classLaunchPresentation(state({ kind: "scheduled", phase: "idle", canTeacherStartNow: true, canTeacherOpenEarly: true }));
    expect(early.primary?.action).toBe("live"); expect(early.secondary?.action).toBe("early");
    expect(early.secondary?.label).toBe("Prepare room");
    const waiting = classLaunchPresentation(state({ kind: "scheduled", phase: "waiting", canTeacherStartNow: true, canTeacherOpenEarly: true }));
    expect(waiting.secondary?.label).toBe("Open waiting room");
    expect(classLaunchPresentation(state({ kind: "scheduled", phase: "live", canTeacherStartNow: true })).secondary).toBeUndefined();
  });
  it("resumes every open room including Beta UUID with no code and distinguishes prep from student-visible waiting", () => {
    const active = { sessionId: "vcs_existing", canTeacherJoinVideo: true, canTeacherStartNow: true, kind: "scheduled" as const };
    const prep = classLaunchPresentation(state({ ...active, phase: "idle", classPhase: "prep" }));
    expect(prep.primary?.label).toBe("Resume preparation"); expect(prep.secondary?.action).toBe("live");
    const wait = classLaunchPresentation(state({ ...active, phase: "waiting", classPhase: "waiting", canStudentEnterWaiting: true }));
    expect(wait.label).toBe("Waiting room open"); expect(wait.primary?.action).toBe("resume");
    for (const kind of ["scheduled", "extra"] as const) {
      const live = classLaunchPresentation(state({ ...active, kind, phase: "live", classPhase: "live", sessionId: "20000000-0000-4000-8000-000000000001", joinCode: null }));
      expect(live.primary?.label).toBe("Resume class"); expect(live.secondary).toBeUndefined();
    }
    const uncertain = classLaunchPresentation(state({ sessionId: "vcs_existing" }));
    expect(uncertain.primary?.action).toBe("retry");
  });
});
