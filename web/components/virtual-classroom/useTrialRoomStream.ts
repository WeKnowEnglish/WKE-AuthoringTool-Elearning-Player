import type { ClassroomRealtimeShadowHealth } from "./useClassroomRealtimeShadowPresence";
import type { ClassroomParticipantPresence, ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";

/** Serialized, version-ordered server transport. No guest Supabase JWT or channel. */
export function startTrialRoomStream(sessionId: string, publish: (update: (current: ClassroomRealtimeShadowHealth) => ClassroomRealtimeShadowHealth) => void) {
  let disposed = false;
  let timer: ReturnType<typeof setTimeout>;
  const controller = new AbortController();
  let delay = 400;
  const poll = async () => {
    if (disposed) return;
    try {
      const response = await fetch(`/api/trial-classroom/${encodeURIComponent(sessionId)}`, { cache: "no-store", signal: AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]) });
      if ([401,403,410].includes(response.status)) {
        disposed = true;
        publish(current => ({ ...current, terminal: response.status===410 ? "ended" : "denied", snapshot:"failed", channel:"idle", runtimeSnapshot:null, runtimePatch:null, participants:[] }));
        return;
      }
      const body = await response.json() as { snapshot?: ClassroomRuntimeSnapshot; participants?: ClassroomParticipantPresence[] };
      if (!response.ok || !body.snapshot) throw new Error("Retry");
      const snapshot = body.snapshot;
      if (!disposed) publish(current => current.snapshotVersion !== null && snapshot.stateVersion < current.snapshotVersion ? current :
        { ...current, snapshot:"loaded", channel:"connected", recovery:current.recovery==="reconnecting"?"recovered":"idle", runtimeSnapshot:snapshot, runtimePatch:null, snapshotVersion:snapshot.stateVersion, participants:body.participants ?? [] });
      delay = 400;
    } catch {
      if (!disposed) publish(current => ({ ...current, channel:"connecting", recovery:"reconnecting" }));
      delay = Math.min(delay*2,5000);
    }
    if (!disposed) timer = setTimeout(poll,delay);
  };
  void poll();
  return () => { disposed=true; clearTimeout(timer); controller.abort(); };
}
