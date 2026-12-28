import Link from "next/link";
import { BookOpen, CalendarDays, ClipboardList, Plus, UsersRound } from "lucide-react";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";

import { ClassWorkspaceLink } from "./ClassWorkspaceLink";
import styles from "./ClassWorkflowIndex.module.css";

/** A small class chooser, not a second lesson editor or student database. */
export function ClassWorkflowIndex({ mode, classes, failed, beta }: {mode:"plan"|"students";classes:TeacherClassSummary[];failed:boolean;beta:boolean}) {
  const plan = mode === "plan";
  const active = classes.filter(row=>!row.archived_at);
  return <div className={styles.page}>
    <header className={styles.header}><h1>{plan ? "Plan" : "Students"}</h1><Link href="/teacher/classes/new" className={styles.action}><Plus size={16} aria-hidden/>New class</Link></header>
    <section className={styles.list} aria-labelledby="choose-class-heading"><div className={styles.header}><h2 id="choose-class-heading">Choose a class</h2><Link className={styles.all} href="/teacher/classes">All classes</Link></div>
      {failed ? <p role="status" className="mt-3">Could not load classes. <Link className="underline" href="/teacher/classes">Open Classes</Link> to retry.</p> : active.length ? <ul className="mt-2 divide-y" style={{borderColor:"var(--teacher-border)"}}>{active.map(row=><li key={row.id} className={styles.row} style={{borderColor:"var(--teacher-border)"}}><div className={styles.identity}><UsersRound size={19} aria-hidden/><div className="min-w-0 flex-1"><strong className="block break-words">{row.title}</strong><span className="text-sm" style={{color:"var(--teacher-muted)"}}>{row.enrollmentCount} student{row.enrollmentCount===1 ? "":"s"}{row.class_kind === "trial" ? " · Trial" : ""}</span></div></div><div className={styles.actions}>
        <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,plan?"lesson":"students",plan?undefined:"roster")} className={styles.action}>{plan ? <BookOpen size={17} aria-hidden/> : <UsersRound size={17} aria-hidden/>}{plan ? "Lessons" : "Roster"}<span className="sr-only"> {row.title}</span></ClassWorkspaceLink>
        {!plan ? <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"students","homework")} className={styles.action}><ClipboardList size={17} aria-hidden/>Homework<span className="sr-only"> {row.title}</span></ClassWorkspaceLink> : !beta ? <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"schedule")} className={styles.action}><CalendarDays size={17} aria-hidden/>Schedule<span className="sr-only"> {row.title}</span></ClassWorkspaceLink> : null}
        </div></li>)}</ul> : <p className="mt-3" style={{color:"var(--teacher-muted)"}}>No active classes. Create a class or open All classes to view previously archived work.</p>}
      </section>
    {plan ? <nav aria-label="Planning tools" className={styles.tools}><h2>Planning tools</h2><div className={styles.actions}><Link className={styles.action} href="/teacher/activity-builder/tracks">Learning tracks</Link>{!beta ? <><Link className={styles.action} href="/teacher/libraries/course-map">Course map</Link><Link className={styles.action} href="/teacher/availability">Trial availability</Link></> : null}</div></nav> : null}
  </div>;
}
