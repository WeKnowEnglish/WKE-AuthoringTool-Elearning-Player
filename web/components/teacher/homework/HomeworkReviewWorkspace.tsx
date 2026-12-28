"use client";

import Link from "next/link";
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardList, UserRound } from "lucide-react";
import { summarizeHomeworkReview, type ReviewRow } from "@/lib/teacher/homework-review-roster";
import styles from "./HomeworkReviewWorkspace.module.css";

const STUDENT_PARAM = "reviewStudent";
const FILTER_PARAM = "reviewFilter";
type ReviewSelection = { studentId: string | null; filter: "all" | "pending" };
function selectionFromLocation(): ReviewSelection {
  const params = new URLSearchParams(window.location.search);
  return { studentId: params.get(STUDENT_PARAM), filter: params.get(FILTER_PARAM) === "pending" ? "pending" : "all" };
}
function statusLabel(row: ReviewRow) {
  return row.status === "submitted" ? "Submitted" : row.status === "in_progress" ? "In progress" : "Not started";
}
function when(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
export function HomeworkReviewWorkspace({ classId, classTitle, title, kind, dueAt, rows, details, description, extraStat, manualReviewSupported = true }: {
  classId: string; classTitle: string; title: string; kind: string; dueAt: string | null;
  rows: readonly ReviewRow[]; details: Record<string, ReactNode>; description?: ReactNode; extraStat?: ReactNode; manualReviewSupported?: boolean;
}) {
  const [selection, setSelection] = useState<ReviewSelection>({ studentId: null, filter: "all" });
  const detailRef = useRef<HTMLDivElement>(null);
  const summary = summarizeHomeworkReview(rows);
  const visible = manualReviewSupported && selection.filter === "pending" ? rows.filter(row => row.needsReview && row.status === "submitted") : rows;
  const selected = visible.find(row => row.studentId === selection.studentId) ?? visible.find(row => row.needsReview) ?? visible.find(row => row.status === "submitted") ?? visible[0];
  const index = selected ? visible.indexOf(selected) : -1;
  useEffect(() => {
    const restore = () => setSelection(selectionFromLocation());
    restore(); window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    detailRef.current?.querySelectorAll<HTMLAudioElement>("[hidden] audio").forEach(audio => audio.pause());
  }, [selected?.studentId]);
  const navigate = (next: ReviewSelection, focusDetail = false) => {
    const url = new URL(window.location.href);
    if (next.studentId) url.searchParams.set(STUDENT_PARAM, next.studentId); else url.searchParams.delete(STUDENT_PARAM);
    if (next.filter === "pending") url.searchParams.set(FILTER_PARAM, "pending"); else url.searchParams.delete(FILTER_PARAM);
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    setSelection(next);
    if (focusDetail && window.matchMedia("(max-width: 760px)").matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ block: "start" }));
  };
  return <div className={styles.review} data-homework-review>
    <header className={styles.heading}>
      <Link href={`/teacher/classes/${encodeURIComponent(classId)}?tab=students&view=homework`} className={styles.back}><ArrowLeft size={19} aria-hidden /> <span>Homework</span></Link>
      <div className={styles.titleIcon}><ClipboardList size={30} aria-hidden /></div>
      <div className={styles.title}><p>{classTitle} · {kind}</p><h1>{title}</h1><p className={styles.subtitle}>Homework results</p></div>
      {when(dueAt) ? <span className={styles.due}><CalendarDays size={17} aria-hidden />Due: {when(dueAt)}</span> : null}
    </header>
    <div className={styles.stats} aria-label="Class homework summary">
      <div><span><strong>{summary.submitted} of {summary.assigned}</strong> submitted</span><progress aria-label="Submitted" max={Math.max(1, summary.assigned)} value={summary.submitted}/></div>
      <div>{manualReviewSupported ? <span><strong>{summary.needsReview}</strong> need review</span> : <span>Read-only submissions</span>}</div>
      <div><span><strong>{summary.notStarted}</strong> not started</span>{summary.drafts > 0 ? <small>{summary.drafts} in progress</small> : null}</div>
      {extraStat ? <div>{extraStat}</div> : null}
    </div>
    {description ? <div className={styles.description}>{description}</div> : null}
    <div className={styles.columns}>
      <aside className={styles.roster} aria-label="Students">
        <div className={styles.filters} aria-label="Filter students">
          <button type="button" aria-pressed={selection.filter === "all"} onClick={() => navigate({ ...selection, filter: "all" })}>All ({rows.length})</button>
          {manualReviewSupported ? <button type="button" aria-pressed={selection.filter === "pending"} onClick={() => navigate({ ...selection, filter: "pending" })}>To review ({summary.needsReview})</button> : null}
        </div>
        <div className={styles.rosterScroll}>
          {visible.length ? visible.map(row => <button type="button" key={row.studentId} className={styles.student} aria-current={selected?.studentId === row.studentId ? "true" : undefined} onClick={() => navigate({ ...selection, studentId: row.studentId }, true)}>
            <span className={styles.selectionMark} aria-hidden>{selected?.studentId === row.studentId ? <Check size={15}/> : <UserRound size={15}/>}</span>
            <span className={styles.studentName}>{row.displayName}{row.historical ? <small>Past work</small> : null}</span>
            <span className={styles.badges}><span className={styles.badge} data-status={row.status}>{statusLabel(row)}</span>{row.needsReview ? <span className={styles.badge} data-status="pending">Needs review</span> : null}</span>
            <span className={styles.score}>{row.score ?? "–"}</span>
          </button>) : <p className={styles.empty}>{selection.filter === "pending" ? "No submitted work needs grading." : "No assigned students or saved work."}</p>}
        </div>
      </aside>
      <section className={styles.detail} aria-label="Selected student's work" ref={detailRef}>
        {selected ? <>
          <div className={styles.detailHeader}><div className={styles.detailIdentity}><h2>{selected.displayName}</h2><span className={styles.badge} data-status={selected.status}>{statusLabel(selected)}</span>{selected.needsReview ? <span className={styles.badge} data-status="pending">Needs review</span> : null}{selected.score ? <span className={styles.score}>{selected.score}</span> : null}</div>
            <div className={styles.navigation}><button type="button" disabled={index <= 0} onClick={() => navigate({ ...selection, studentId: visible[index-1]!.studentId })}><ChevronLeft size={17} aria-hidden />Previous</button><button type="button" disabled={index === visible.length-1} onClick={() => navigate({ ...selection, studentId: visible[index+1]!.studentId })}>Next<ChevronRight size={17} aria-hidden /></button></div>
          </div>
          <div className={styles.updated}>{selected.historical ? "Past work · " : ""}{when(selected.submittedAt) ? `Submitted ${when(selected.submittedAt)}` : when(selected.updatedAt) ? `Last saved ${when(selected.updatedAt)}` : "No work saved"}</div>
          {!details[selected.studentId] ? <div className={styles.empty}>No work has been saved by this student yet.</div> : null}
        </> : <div className={styles.empty}>Choose a student to review their work.</div>}
        {Object.entries(details).map(([studentId, content]) => <div key={studentId} data-review-student={studentId} hidden={studentId !== selected?.studentId} className={styles.studentDetail}>{content}</div>)}
      </section>
    </div>
  </div>;
}

export function ReviewPart({ title, status, children }: { title: string; status?: string; children: ReactNode }) {
  return <article className={styles.part}><header><h3>{title}</h3>{status ? <span>{status}</span> : null}</header>{children}</article>;
}
export function ReviewAnswer({ label, answer, correct, expected }: { label: string; answer: ReactNode; correct?: boolean; expected?: string }) {
  return <div className={styles.answer}><div><dt>{label}</dt><dd>{answer}</dd>{correct === false && expected ? <p className={styles.expected}>Expected: {expected}</p> : null}</div>{correct !== undefined ? <span className={styles.badge} data-status={correct ? "submitted" : "incorrect"}>{correct ? "Correct" : "Incorrect"}</span> : null}</div>;
}

/** One activity at a time; hidden parts preserve the learner artifact and review navigation. */
export function ReviewPartTabs({ children }: { children: ReactNode }) {
  const parts = Children.toArray(children).filter(isValidElement);
  const [active, setActive] = useState(0);
  const current = Math.min(active, parts.length-1);
  const label = (part: typeof parts[number], i: number) => (part.props as { title?: string }).title ?? `Part ${i+1}`;
  if (!parts.length) return null;
  if (parts.length === 1) return <>{parts[0]}</>;
  return <div className={styles.partTabs}>
    {parts.length>6 ? <label className={styles.partSelect}>Activity part<select aria-label="Activity part" value={current} onChange={event=>setActive(Number(event.target.value))}>{parts.map((part,i)=><option key={part.key??i} value={i}>{label(part,i)}</option>)}</select></label> : <div className={styles.partNavigation} role="group" aria-label="Activity parts">{parts.map((part,i)=><button type="button" key={part.key??i} aria-pressed={current===i} onClick={()=>setActive(i)}>{label(part,i)}</button>)}</div>}
    {parts.map((part,i)=><div key={part.key??i} hidden={i!==current}>{part}</div>)}
  </div>;
}