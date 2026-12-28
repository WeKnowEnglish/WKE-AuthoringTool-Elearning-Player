import Link from "next/link";
import { BookOpen, CalendarDays, ClipboardList, Plus, UsersRound } from "lucide-react";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import { TeacherPageHeader, TeacherPanel } from "./TeacherWorkspaceUI";
import { ClassWorkspaceLink } from "./ClassWorkspaceLink";
import styles from "./TeacherWorkspace.module.css";

/** A small class chooser, not a second lesson editor or student database. */
export function ClassWorkflowIndex({ mode, classes, failed, beta }: {mode:"plan"|"students";classes:TeacherClassSummary[];failed:boolean;beta:boolean}) {
  const plan = mode === "plan";
  const active = classes.filter(row=>!row.archived_at);
  return <div className="mx-auto w-full max-w-5xl space-y-4">
    <TeacherPageHeader title={plan ? "Plan" : "Students"} description={plan ? "Choose a class to prepare its lessons or reuse an existing learning track." : "Choose a class to manage its roster, homework and results."} actions={<Link href="/teacher/classes/new" className={styles.primaryAction}><Plus size={18} aria-hidden/>New class</Link>}/>
    {plan ? <TeacherPanel className="flex flex-wrap items-center gap-3"><Link className={styles.primaryAction} href="/teacher/activity-builder/tracks">Learning tracks</Link>{!beta ? <><Link className={styles.primaryAction} href="/teacher/libraries/course-map">Course map</Link><Link className={styles.primaryAction} href="/teacher/availability">Trial availability</Link></> : null}</TeacherPanel> : null}
    <TeacherPanel aria-labelledby="choose-class-heading"><h2 id="choose-class-heading" className="text-xl font-bold">Choose a class</h2>
      {failed ? <p role="status" className="mt-3">Could not load classes. <Link className="underline" href="/teacher/classes">Open Classes</Link> to retry.</p> : active.length ? <ul className="mt-2 divide-y" style={{borderColor:"var(--teacher-border)"}}>{active.map(row=><li key={row.id} className="flex flex-wrap items-center gap-3 py-3" style={{borderColor:"var(--teacher-border)"}}><UsersRound size={22} aria-hidden/><div className="min-w-0 flex-1"><strong className="block break-words">{row.title}</strong><span className="text-sm" style={{color:"var(--teacher-muted)"}}>{row.enrollmentCount} student{row.enrollmentCount===1 ? "":"s"}{row.class_kind === "trial" ? " · Trial" : ""}</span></div><div className="flex flex-wrap gap-2">
        <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,plan?"lesson":"students",plan?undefined:"roster")} className={styles.primaryAction}>{plan ? <BookOpen size={17} aria-hidden/> : <UsersRound size={17} aria-hidden/>}{plan ? "Lessons" : "Roster"}<span className="sr-only"> {row.title}</span></ClassWorkspaceLink>
        {!plan ? <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"students","homework")} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold" style={{borderColor:"var(--teacher-border-strong)"}}><ClipboardList size={17} aria-hidden/>Homework<span className="sr-only"> {row.title}</span></ClassWorkspaceLink> : !beta ? <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"schedule")} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 font-semibold" style={{borderColor:"var(--teacher-border-strong)"}}><CalendarDays size={17} aria-hidden/>Schedule<span className="sr-only"> {row.title}</span></ClassWorkspaceLink> : null}
        </div></li>)}</ul> : <p className="mt-3" style={{color:"var(--teacher-muted)"}}>No active classes. Create a class or open All classes to view previously archived work.</p>}
      <Link className="mt-3 inline-flex min-h-11 items-center font-semibold underline" href="/teacher/classes">All classes</Link>
    </TeacherPanel>
  </div>;
}
