"use client";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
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
