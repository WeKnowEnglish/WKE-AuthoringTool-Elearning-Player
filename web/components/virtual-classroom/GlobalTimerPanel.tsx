"use client";

import { useEffect, useState } from "react";
import type { GlobalTimerState } from "@/lib/classroom-tools/timer";
import { elapsedMs, formatTimerMs, remainingMs } from "@/lib/classroom-tools/timer";
import { ToolkitPanel } from "@/components/classroom-tools/ToolkitPanel";

type Props = {
  busy: boolean;
  onCommand: (command: Record<string, unknown>) => Promise<void>;
  timer: GlobalTimerState;
  localOnly?: boolean;
};
const presets = [30, 60, 120, 300, 600];
function useTimerDisplay(timer: GlobalTimerState) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (timer.status !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer.status]);
  const ms = timer.mode === "stopwatch" ? elapsedMs(timer, now) : remainingMs(timer, now);
  return { ms, expired: timer.mode === "countdown" && timer.status !== "idle" && ms === 0 };
}

export function GlobalTimerPanelContent({ busy, onCommand, timer, localOnly = false }: Props) {
  const { ms, expired } = useTimerDisplay(timer);
  const [seconds, setSeconds] = useState(() => Math.max(1, Math.round(timer.durationMs / 1000)));
  const maxSeconds = localOnly ? 7200 : 3600;
  const durationMs = timer.mode === "countdown" ? Math.min(maxSeconds, Math.max(1, Math.round(seconds) || 1)) * 1000 : timer.durationMs;
  return <ToolkitPanel>
    <div><h2 className="text-base font-semibold text-slate-900">Timer</h2><p className="text-xs text-slate-500">{localOnly ? "On this device only. Screen share to present it." : "Session timer · survives activity switches"}</p></div>
    <p role="timer" aria-label="Time" className="text-center font-mono text-5xl font-extrabold tabular-nums text-slate-900">{formatTimerMs(timer.mode === "countdown" ? Math.ceil(ms / 1000) * 1000 : ms)}</p>
    <p role="status" className="text-center text-sm font-semibold text-slate-500">{timer.mode === "countdown" ? "Countdown" : "Stopwatch"} · {expired ? "Time is up" : timer.status}{!localOnly && !timer.visibleToStudents ? " · hidden from students" : ""}</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Timer mode">
      <button type="button" disabled={busy} aria-pressed={timer.mode === "countdown"} onClick={() => void onCommand({ type: "SET_TIMER_MODE", mode: "countdown" })}>Countdown</button>
      <button type="button" disabled={busy} aria-pressed={timer.mode === "stopwatch"} onClick={() => void onCommand({ type: "SET_TIMER_MODE", mode: "stopwatch" })}>Stopwatch</button>
    </div>
    {timer.mode === "countdown" && <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Time presets">
        {presets.map(s => <button type="button" key={s} disabled={busy} aria-pressed={seconds === s} onClick={() => setSeconds(s)}>{s < 60 ? `${s}s` : `${s / 60}m`}</button>)}
      </div>
      <label className="block text-sm font-semibold text-slate-700">Duration (seconds)
        <input type="number" min={1} max={maxSeconds} value={seconds} onChange={e => setSeconds(Number(e.target.value))} className="mt-1 block w-32 rounded border px-2 py-1" />
      </label>
    </>}
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} className="bg-teal-700 font-bold" onClick={() => void onCommand({ type: "START_TIMER", durationMs })}>{timer.status === "running" ? "Restart" : "Start"}</button>
      <button type="button" disabled={busy || timer.status !== "running" || expired} onClick={() => void onCommand({ type: "PAUSE_TIMER" })}>Pause</button>
      <button type="button" disabled={busy || timer.status !== "paused" || expired} onClick={() => void onCommand({ type: "RESUME_TIMER" })}>Resume</button>
      <button type="button" disabled={busy || timer.mode !== "countdown"} onClick={() => void onCommand({ type: "ADD_TIMER_MS", milliseconds: 15_000 })}>+15s</button>
      <button type="button" disabled={busy || timer.mode !== "countdown"} onClick={() => void onCommand({ type: "ADD_TIMER_MS", milliseconds: 60_000 })}>+1 min</button>
      <button type="button" disabled={busy} onClick={() => void onCommand({ type: "RESET_TIMER", durationMs })}>Reset</button>
      {!localOnly && <button type="button" disabled={busy} onClick={() => void onCommand({ type: "SET_TIMER_VISIBLE", visibleToStudents: !timer.visibleToStudents })}>{timer.visibleToStudents ? "Hide from students" : "Show to students"}</button>}
    </div>
  </ToolkitPanel>;
}

/** Compact timer display for students (and host header). */
export function GlobalTimerBannerContent({ role, timer }: { role: "host" | "member"; timer: GlobalTimerState }) {
  const { ms } = useTimerDisplay(timer);
  if (role === "member" && !timer.visibleToStudents) return null;
  if (timer.status === "idle" && timer.mode === "countdown") return null;
  return <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center">
    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Class timer</p>
    <p className="font-mono text-2xl font-extrabold tabular-nums text-slate-900">{formatTimerMs(ms)}</p>
  </div>;
}
