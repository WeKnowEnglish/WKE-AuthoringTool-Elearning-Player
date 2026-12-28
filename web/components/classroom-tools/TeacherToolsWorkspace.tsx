"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Maximize2, Minimize2, Pin, Monitor, Video } from "lucide-react";
import { TeacherPageHeader } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { localTools, liveOnlyTools } from "./tool-catalog";
import { useTeacherToolkit, useTeacherToolkitState } from "./TeacherToolkitProvider";
import LocalToolkitPanel from "./LocalToolkitPanel";
import styles from "./TeacherToolsWorkspace.module.css";

export function TeacherToolsWorkspace({ liveHref }: { liveHref: string | null }) {
  const { store } = useTeacherToolkit();
  const state = useTeacherToolkitState();
  const [present, setPresent] = useState(false);
  useEffect(() => {
    if (!present) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setPresent(false); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [present]);
  const selected = localTools.find(t=>t.id===state.activeTool)!;
  return <div className={styles.workspace}>
    <TeacherPageHeader title="Teacher toolkit" description="Choose a tool whenever your lesson needs it."/>
    <div className={styles.layout}>
      <aside className={styles.selector} aria-label="Choose a teaching tool">
        <div className={styles.mode}><Monitor size={18} aria-hidden/><div><strong>On this device</strong><p>In-person lessons or screen sharing</p></div></div>
        {[{label:"Manage time", ids:["timer"]},{label:"Choose & group learners", ids:["picker","groups"]},{label:"Support activities",ids:["dice","board"]}].map(group=><section key={group.label}>
          <h2>{group.label}</h2>
          {localTools.filter(tool=>group.ids.includes(tool.id)).map(tool=><button type="button" key={tool.id} aria-label={tool.label} aria-pressed={state.activeTool===tool.id} onClick={()=>store.selectTool(tool.id)}><tool.icon size={22} aria-hidden/><span><strong>{tool.label}</strong><small>{tool.detail}</small></span></button>)}
        </section>)}
      </aside>
      <div className={present ? styles.present : styles.main}>
        <header className={styles.panelHeader}><div><p className={styles.modeLabel}>PRIVATE · LOCAL TOOL</p><h2>{selected.label}</h2></div>
          <div className={styles.actions}><button type="button" onClick={()=>store.openTool(state.activeTool)} aria-pressed={state.sticky} title="Keep this tool available as you navigate"><Pin size={18} aria-hidden/> <span>Pin</span></button>
          <button type="button" onClick={()=>setPresent(!present)}>{present?<Minimize2 size={18} aria-hidden/>:<Maximize2 size={18} aria-hidden/>} {present?"Exit presentation":"Present"}</button></div>
        </header>
        <div className={styles.panelBody}><LocalToolkitPanel /></div>
        {state.sticky && <p role="status" className={styles.pinned}>Pinned — your tool follows you to other teacher pages. <button type="button" onClick={store.dismiss}>Unpin</button></p>}
      </div>
    </div>
    <section className={styles.live} aria-label="Live classroom tools">
      <div className={styles.mode}><Video size={22} aria-hidden/><div><strong>In the live classroom</strong><p>Open Tools inside a native live room to work with admitted learners. Some older Beta rooms do not offer synchronized tools yet. The timer, dice, picker and groups use the same controls with synchronized classroom state; local results never broadcast automatically.</p></div></div>
      <div className={styles.liveGrid}>{liveOnlyTools.map(tool=><article key={tool.label}><tool.icon size={22} aria-hidden/><div><h3>{tool.label}</h3><p>{tool.detail}</p></div></article>)}</div>
      {liveHref ? <Link className={styles.liveLink} href={liveHref}>Go to live teaching →</Link> : <p className={styles.modeLabel}>Live room tools require an eligible hosting account.</p>}
    </section>
  </div>;
}
