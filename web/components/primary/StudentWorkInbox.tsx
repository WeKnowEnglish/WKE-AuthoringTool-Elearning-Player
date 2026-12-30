"use client";

import Link from "next/link";
import Image from "next/image";
import { useId, useSyncExternalStore } from "react";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, ChevronDown, ClipboardList, FileText, PencilLine, UsersRound } from "lucide-react";
import { CLASS_HOMEWORK_PAYLOAD_LABELS, type StudentHomeworkCard } from "@/lib/class-homework/types";
import { studentWorkGroups } from "@/lib/class-homework/student-work";
import { StudentHomeGreeting } from "@/components/primary/StudentHomeGreeting";
import styles from "./StudentWorkInbox.module.css";

type Props = {
  enrolled: boolean;
  items: StudentHomeworkCard[];
  tone?: "primary" | "secondary";
  homeworkPathPrefix?: string;
  onJoinClass?: () => void;
  joinHref?: string;
  showGreeting?: boolean;
  compact?: boolean;
};

const noSubscribe = () => () => {};
/** SSR has a stable time zone; after hydration display the learner's local due date. */
function DueDate({ dueAt }: { dueAt: string | null }) {
  const timezone = useSyncExternalStore(noSubscribe, () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", () => "UTC");
  const date = dueAt ? new Date(dueAt) : null;
  if (!date || !Number.isFinite(date.getTime())) return <span className={styles.due}>No due date</span>;
  return <time className={styles.due} dateTime={dueAt!}><CalendarDays size={15} aria-hidden/>Due {new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:timezone}).format(date)}</time>;
}

function WorkIcon({ item }: { item: StudentHomeworkCard }) {
  const Icon = item.completedAt ? CheckCircle2 : item.payload.type === "external_note" ? FileText : ["writing_prompt","picture_writing","question_writing"].includes(item.payload.type) ? PencilLine : ["pack_flashcards","word_pack_practice","read_and_answer","picture_story"].includes(item.payload.type) ? BookOpen : ClipboardList;
  return <span className={styles.rowIcon} aria-hidden><Icon size={19}/></span>;
}

/** Shared home and class inbox. No percentage/resume claim is inferred from an
 * assigned item: the card only knows a completion receipt, not partial progress. */
export function StudentWorkInbox({ enrolled, items, tone="primary", homeworkPathPrefix="/primary/homework", onJoinClass, joinHref="/join-class", showGreeting=true, compact=false }: Props) {
  const headingId = useId();
  const { next, upcoming, completed, closed } = studentWorkGroups(items);
  const href = (id:string) => homeworkPathPrefix + "/" + encodeURIComponent(id);
  const renderRows = (rows: StudentHomeworkCard[]) => <ul className={styles.list}>{rows.map(item=><li key={item.id}>
    <Link className={styles.row} href={href(item.id)}>
      <WorkIcon item={item}/>
      <span className={styles.identity}><strong>{item.title}</strong><small>{!compact && item.classTitle ? item.classTitle + " · " : ""}{CLASS_HOMEWORK_PAYLOAD_LABELS[item.payload.type]}</small><DueDate dueAt={item.dueAt}/></span>
      {item.completedAt ? <span className={styles.status} data-completed>Done{item.status === "closed" ? " · Closed" : ""}</span> : item.status === "closed" ? <span className={styles.status}>Closed</span> : null}
      <ArrowRight size={17} className={styles.arrow} aria-hidden/>
    </Link>
  </li>)}</ul>;
  return <section className={styles.inbox} data-student-work data-tone={tone} data-compact={compact} aria-labelledby={headingId}>
    {enrolled ? <>
      <header className={styles.heading}>
        {showGreeting ? <StudentHomeGreeting id={headingId} className={styles.greeting}/> : <h2 id={headingId}>Your work</h2>}
        {showGreeting ? <h2>Today&apos;s learning</h2> : null}
      </header>
      {next ? <div className={styles.hero}>
        <Image className={styles.art} src="/teacher-resources/school.webp" width={384} height={384} alt="" />
        <div className={styles.heroText}>
          <span className={styles.eyebrow}>Next assignment</span>
          <h3>{next.title}</h3>
          <p>{!compact && next.classTitle ? next.classTitle + " · " : ""}{CLASS_HOMEWORK_PAYLOAD_LABELS[next.payload.type]}</p>
          <DueDate dueAt={next.dueAt}/>
          <Link className={styles.primary} href={href(next.id)}>Start next <ArrowRight size={18} aria-hidden/></Link>
        </div>
      </div> : <div className={styles.empty}><CheckCircle2 size={23} aria-hidden/><p>{completed.length || closed.length ? "No unfinished assigned work right now." : "No assignments right now. Your teacher’s work will appear here."}</p></div>}
      {upcoming.length ? <section className={styles.group} aria-label="Up next"><h3>Up next</h3>{renderRows(upcoming.slice(0,3))}{upcoming.length > 3 ? <details className={styles.fold}><summary>More assignments ({upcoming.length-3}) <ChevronDown size={17} aria-hidden/></summary>{renderRows(upcoming.slice(3))}</details> : null}</section> : null}
      {completed.length ? <details className={styles.fold}><summary>Completed ({completed.length})<ChevronDown size={17} aria-hidden/></summary>{renderRows(completed)}</details> : null}
      {closed.length ? <details className={styles.fold}><summary>Closed ({closed.length})<ChevronDown size={17} aria-hidden/></summary>{renderRows(closed)}</details> : null}
    </> : <>
      <header className={styles.heading}><h2 id={headingId}>Join Class</h2></header>
      <div className={styles.empty}><UsersRound size={27} aria-hidden/><p>Enter your teacher&apos;s class code to get assignments and class updates.</p></div>
      {onJoinClass ? <button type="button" onClick={onJoinClass} className={styles.primary}>Join Class</button> : <Link href={joinHref} className={styles.primary}>Join Class</Link>}
    </>}
  </section>;
}
