"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { BookOpen, CalendarDays, ChevronDown, ClipboardList, MessageCircle, UsersRound } from "lucide-react";
import styles from "./TeachingDesk.module.css";
const noSubscribe = () => () => {};
const dateLabel = () => new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date());

export function DeskDate() {
  const label = useSyncExternalStore(noSubscribe, dateLabel, () => "Your teaching workspace");
  return <span>{label}</span>;
}
export function DeskClassPicker({ classes, selectedId }: { classes: {id: string;title: string}[];selectedId: string }) {
  const router = useRouter();
  return <label className="block text-sm font-semibold" style={{color:"var(--teacher-muted)"}}><span className="sr-only">Class to teach</span>
    <select aria-label="Class to teach" value={selectedId} onChange={event => router.push(`/teacher?classId=${encodeURIComponent(event.target.value)}`)} className="w-full rounded-lg border px-3 py-2 text-lg font-bold" style={{background:"var(--teacher-input)",color:"var(--teacher-fg)",borderColor:"var(--teacher-border-strong)"}}>
      {classes.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select>
  </label>;
}


const disclosureIcons = { assignments: ClipboardList, classes: UsersRound, calendar: CalendarDays, print: BookOpen, help: MessageCircle };
export function DeskDisclosure({ icon, title, subtitle, order, children }: {
  icon: keyof typeof disclosureIcons;
  title: string;
  subtitle?: string;
  order: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const Icon = disclosureIcons[icon];
  return <div className={styles.disclosure} data-desk-disclosure data-open={open} style={{ order }}>
    <button type="button" className={styles.disclosureToggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <Icon size={18} aria-hidden/>
      <span>{title}</span>
      {subtitle ? <small>{subtitle}</small> : null}
      <ChevronDown size={16} className={styles.disclosureChevron} aria-hidden/>
    </button>
    <div id={id} className={styles.disclosureBody}>{children}</div>
  </div>;
}
