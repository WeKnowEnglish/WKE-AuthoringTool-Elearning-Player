"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";
import Link from "next/link";
import { useTeacherToolkit, useTeacherToolkitState } from "./TeacherToolkitProvider";
import { localTools } from "./tool-catalog";
import { elapsedMs, formatTimerMs, remainingMs } from "@/lib/classroom-tools/timer";
import styles from "./TeacherToolkitFloat.module.css";

// Only the small sticky launcher loads on other teacher pages. Tool panels are
// requested when a teacher actually expands the pinned tool.
const LocalToolkitPanel = lazy(() => import("./LocalToolkitPanel"));

export function TeacherToolkitFloat() {
  const { store } = useTeacherToolkit();
  const state = useTeacherToolkitState();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!state.sticky || state.timer.status !== "running") return;
    const id = window.setInterval(() => {
      const t=Date.now(); setNow(t); store.tickTimer(t);
    },250);
    return () => window.clearInterval(id);
  },[state.sticky,state.timer.status,store]);
  if (!state.sticky || typeof document === "undefined") return null;
  const target = document.querySelector<HTMLElement>("[data-teacher-root]") ?? document.body;
  const tool = localTools.find(t => t.id === state.activeTool)!;
  const display = state.timer.mode === "stopwatch" ? elapsedMs(state.timer,now) : remainingMs(state.timer,now);
  const label = state.activeTool==="timer" ? formatTimerMs(state.timer.mode==="countdown"?Math.ceil(display/1000)*1000:display) : tool.label;
  if (!state.expanded) return createPortal(<button type="button" className={styles.fab} onClick={store.expand} aria-label="Expand teacher toolkit"><tool.icon size={20} aria-hidden/> {label} <span>Tools</span></button>,target);
  return createPortal(<aside className={styles.float} aria-label="Pinned local teacher toolkit" onKeyDown={e=>{if(e.key==="Escape")store.minimize();}}>
    <header><strong>Teacher tools</strong><span>Local</span><button type="button" aria-label="Minimize toolkit" onClick={store.minimize}><ChevronDown size={20} aria-hidden/></button><button type="button" aria-label="Dismiss toolkit" onClick={store.dismiss}><X size={20} aria-hidden/></button></header>
    <div role="group" aria-label="Select tool" className={styles.choices}>{localTools.map(t=><button key={t.id} type="button" title={t.label} aria-label={t.label} aria-pressed={state.activeTool===t.id} onClick={()=>store.selectTool(t.id)}><t.icon size={20} aria-hidden/></button>)}</div>
    <div className={styles.body}><Suspense fallback={<p>Loading tool…</p>}><LocalToolkitPanel /></Suspense></div>
    <Link className={styles.all} href="/teacher/tools">Open toolkit</Link>
  </aside>,target);
}
