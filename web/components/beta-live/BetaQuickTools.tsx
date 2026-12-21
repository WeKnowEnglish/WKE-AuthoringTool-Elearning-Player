"use client";

import { useEffect, useState } from "react";
import { Clock3, Dices, Minus, Play, Plus, Settings2, Square, X } from "lucide-react";
import { remainingTimerMs, type BetaLessonTimer, type BetaQuickTool } from "@/lib/beta-live/quick-tools";
import styles from "./BetaQuickTools.module.css";

const iconSize = 17;

export function BetaTools({ canSpin, spinEndsAt, offset, busy, onCommand }: {
  canSpin: boolean; spinEndsAt?: number; offset: number; busy: boolean; onCommand: (command: BetaQuickTool["tool"]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(Date.now);
  const spinning = spinEndsAt !== undefined && spinEndsAt > now + offset;
  useEffect(() => {
    if (!spinEndsAt) return;
    const timeout = setTimeout(() => setNow(Date.now()), Math.max(0, spinEndsAt - offset - Date.now()));
    return () => clearTimeout(timeout);
  }, [offset, spinEndsAt]);
  const run = (command: BetaQuickTool["tool"]) => {
    setOpen(false);
    onCommand(command);
  };
  return <div className={styles.tools}>
    <button type="button" className={styles.button} aria-label="Tools" title="Tools"
      aria-expanded={open} onClick={() => setOpen(!open)}>
      <Settings2 size={iconSize} aria-hidden="true" />
    </button>
    {open ? <div role="group" aria-label="Quick tools" className={styles.actions}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.parentElement?.querySelector("button")?.focus();
          setOpen(false);
        }
      }}>
      <button type="button" className={styles.button} aria-label="Show timer" title="Show timer" disabled={busy}
        onClick={() => run("show_timer")}><Clock3 size={iconSize} aria-hidden="true" /></button>
      <button type="button" className={styles.button} aria-label="Spin random picker" disabled={!canSpin || busy || spinning}
        title={canSpin ? "Spin random picker" : "Wait for a learner to join"}
        onClick={() => run("spin")}><Dices size={iconSize} aria-hidden="true" /></button>
    </div> : null}
  </div>;
}

export function BetaTimer({ timer, offset, host, busy, onCommand }: {
  timer: BetaLessonTimer; offset: number; host: boolean; busy: boolean;
  onCommand: (command: BetaQuickTool) => void;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!timer.endsAt) return;
    const interval = setInterval(() => setNow(Date.now()), 125);
    return () => clearInterval(interval);
  }, [timer.endsAt]);
  const remaining = Math.min(timer.remainingMs, remainingTimerMs(timer, now + offset));
  const seconds = Math.ceil(remaining / 1000);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const running = Boolean(timer.endsAt && seconds > 0);
  return <div className={styles.timer} data-finished={seconds === 0 || undefined} aria-label="Class timer">
    <Clock3 size={iconSize} aria-hidden="true" />
    <span role="timer" aria-label={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`}>{time}</span>
    {host ? <div className={styles.actions} role="group" aria-label="Timer controls">
      <button type="button" className={styles.button} disabled={busy || seconds === 0}
        aria-label="Remove 15 seconds" title="Remove 15 seconds" onClick={() => onCommand({ tool: "adjust_timer", deltaMs: -15000 })}>
        <Minus size={iconSize} aria-hidden="true" />
      </button>
      <button type="button" className={styles.button} disabled={busy || seconds >= 3600}
        aria-label="Add 15 seconds" title="Add 15 seconds" onClick={() => onCommand({ tool: "adjust_timer", deltaMs: 15000 })}>
        <Plus size={iconSize} aria-hidden="true" />
      </button>
      <button type="button" className={styles.button} disabled={busy} aria-label={running ? "Stop timer" : "Start timer"}
        title={running ? "Stop timer" : "Start timer"} onClick={() => onCommand({ tool: running ? "stop_timer" : "start_timer" })}>
        {running ? <Square size={iconSize} aria-hidden="true" /> : <Play size={iconSize} aria-hidden="true" />}
      </button>
      <button type="button" className={styles.button} disabled={busy} aria-label="Hide timer" title="Hide timer"
        onClick={() => onCommand({ tool: "hide_timer" })}><X size={iconSize} aria-hidden="true" /></button>
    </div> : null}
  </div>;
}
