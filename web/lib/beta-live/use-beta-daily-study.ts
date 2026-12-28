"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DailyCall, DailyEventObjectAppMessage } from "@daily-co/daily-js";
import { z } from "zod";
import { applyInkCommand, createClassroomInk, inkCommand, type InkCommand } from "@/lib/virtual-classroom/ink";

const topic = "wke-beta-study";
const viewSchema = z.enum(["meeting", "learn"]);
export type BetaRoomView = z.infer<typeof viewSchema>;
const messageSchema = z.discriminatedUnion("type", [
  z.object({ topic: z.literal(topic), type: z.literal("sync") }),
  z.object({ topic: z.literal(topic), type: z.literal("view"), view: viewSchema }),
  z.object({ topic: z.literal(topic), type: z.literal("ink"), command: inkCommand }),
  z.object({ topic: z.literal(topic), type: z.literal("reset") }),
]);

// The teacher owns room state. Daily's token-bound user_id identifies the teacher;
// the message body never grants permission, and never carries private responses.
export function useBetaDailyStudy(call: DailyCall | null, host: boolean, teacherId: string, view: BetaRoomView, onView: (view: BetaRoomView) => void) {
  const state = useRef(createClassroomInk(false));
  const [ink, setInk] = useState(host ? state.current : null);
  const [error, setError] = useState("");
  const currentView = useRef(view);
  currentView.current = view;

  const transmit = useCallback((message: Omit<Extract<z.infer<typeof messageSchema>, { type: "ink" }>, "topic"> |
    { type: "sync" | "reset" } | { type: "view"; view: BetaRoomView }, recipient?: string) => {
    if (!call || call.isDestroyed()) return false;
    try {
      call.sendAppMessage({ topic, ...message }, recipient);
      return true;
    } catch {
      setError("Classroom sharing could not sync. Reconnect to try again.");
      return false;
    }
  }, [call]);

  const apply = useCallback((role: "host" | "member", command: InkCommand) => {
    const next = applyInkCommand(state.current, role, command);
    if (!next) return false;
    state.current = next;
    setInk(next);
    return true;
  }, []);

  const send = useCallback(async (command: InkCommand) => {
    const checked = inkCommand.safeParse(command);
    if (!checked.success || !call || call.isDestroyed()) return false;
    setError("");
    if (host) {
      if (!apply("host", checked.data)) return false;
      // Local drawing remains visible when the teacher is the only one in the room.
      transmit({ type: "ink", command: checked.data });
      return true;
    }
    const teacher = Object.values(call.participants()).find((participant) => participant.user_id === teacherId);
    if (!teacher || checked.data.action !== "stroke" || !state.current.studentPens) return false;
    return transmit({ type: "ink", command: checked.data }, teacher.session_id);
  }, [apply, call, host, teacherId, transmit]);

  useEffect(() => {
    if (!call) return;
    const sync = () => { if (!host) transmit({ type: "sync" }); };
    const replay = (recipient: string) => {
      const current = state.current;
      transmit({ type: "view", view: currentView.current }, recipient);
      transmit({ type: "reset" }, recipient);
      if (current.board.id !== "board") transmit({ type: "ink", command: { action: "clear_board", id: current.board.id, previousId: "board" } }, recipient);
      if (current.screen) transmit({ type: "ink", command: { action: "start_screen", id: current.screen.id } }, recipient);
      for (const surface of ["board", "screen"] as const) {
        const drawing = current[surface];
        if (drawing) for (const stroke of drawing.strokes) {
          transmit({ type: "ink", command: { action: "stroke", surface, surfaceId: drawing.id, stroke } }, recipient);
        }
      }
      for (const [key, page] of Object.entries(current.pages ?? {})) {
        transmit({ type: "ink", command: { action: "open_page", key, id: page.id } }, recipient);
        for (const stroke of page.strokes) transmit({ type: "ink", command: { action: "stroke", surface: "page", pageKey: key, surfaceId: page.id, stroke } }, recipient);
      }
      transmit({ type: "ink", command: { action: "student_pens", enabled: current.studentPens } }, recipient);
    };
    const receive = (event: DailyEventObjectAppMessage) => {
      const sender = call.participants()[event.fromId];
      if (!sender || sender.local) return;
      const result = messageSchema.safeParse(event.data);
      if (!result.success) return;
      const message = result.data;
      if (host) {
        if (message.type === "sync") replay(sender.session_id);
        if (message.type === "ink" && message.command.action === "stroke" && apply("member", message.command)) {
          transmit({ type: "ink", command: message.command });
        }
        return;
      }
      if (sender.user_id !== teacherId) return;
      if (message.type === "view") onView(message.view);
      if (message.type === "reset") {
        state.current = createClassroomInk(false);
        setInk(state.current);
      }
      if (message.type === "ink") apply("host", message.command);
    };
    const participantJoined = () => sync();
    const network = ({ event }: { event: string }) => { if (event === "restored") sync(); };
    call.on("app-message", receive).on("participant-joined", participantJoined).on("network-connection", network);
    sync();
    return () => {
      if (!call.isDestroyed()) call.off("app-message", receive).off("participant-joined", participantJoined).off("network-connection", network);
    };
  }, [apply, call, host, onView, teacherId, transmit]);

  useEffect(() => {
    if (host && call) transmit({ type: "view", view });
  }, [call, host, transmit, view]);

  return { ink, send, error };
}
