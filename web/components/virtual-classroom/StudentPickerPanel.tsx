"use client";

import type { PickerMode, StudentPickerState } from "@/lib/classroom-tools/picker";
import { pickerPool } from "@/lib/classroom-tools/picker";
import { ToolkitPanel } from "@/components/classroom-tools/ToolkitPanel";

type Member = { id: string; name: string; role: string };
type Props = { sessionId: string; members: Member[]; busy: boolean; onCommand: (command: Record<string, unknown>) => Promise<void>; picker: StudentPickerState | null; localOnly?: boolean; };

export function StudentPickerPanelContent({ members, busy, onCommand, picker, localOnly = false }: Props) {
  const nameOf = (id: string) => members.find(m => m.id === id)?.name ?? "Unavailable learner";
  const students = members.filter(m => m.role !== "host" || picker?.includeTeacher);
  if (!picker) return <ToolkitPanel>
    <p>Sync the roster to enable the student picker.</p>
    <button type="button" disabled={busy} className="bg-teal-700 font-bold" onClick={() => void onCommand({type:"SYNC_ROSTER"})}>Sync roster</button>
  </ToolkitPanel>;
  const remaining = pickerPool(picker);
  const eligibleCount = picker.availableStudentIds.filter(id => !picker.excludedStudentIds.includes(id)).length;
  return <ToolkitPanel>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h2 className="text-base font-semibold text-slate-900">Student picker</h2>
        <p className="text-xs text-slate-500">Cycle {picker.cycleNumber} · {remaining.length} left · no repeats until everyone has had a turn.</p>
      </div>
      {!localOnly && <button type="button" disabled={busy} onClick={() => void onCommand({type:"SYNC_ROSTER", includeTeacher:picker.includeTeacher})}>Sync roster</button>}
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Picker mode">
      {(["one","two","presenter"] as PickerMode[]).map(mode => <button key={mode} type="button" disabled={busy} aria-pressed={picker.mode === mode} onClick={() => void onCommand({type:"SET_PICKER_MODE", mode})}>{mode === "one" ? "Pick one" : mode === "two" ? "Pick two" : "Presenter"}</button>)}
    </div>
    <div role="status" className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-5 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Selected</p>
      <p className="mt-1 break-words text-2xl font-extrabold text-slate-900">{picker.currentStudentIds.map(nameOf).join(" · ") || (eligibleCount ? "Ready to pick" : "No eligible learners")}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy || (localOnly && !eligibleCount)} className="bg-teal-700 font-bold" onClick={() => void onCommand({type:"PICK"})}>Pick</button>
      <button type="button" disabled={busy || (localOnly && !eligibleCount)} onClick={() => void onCommand({type:"RESET_PICKER_CYCLE"})}>Reset cycle</button>
    </div>
    {students.length > 0 && <div>
      <p className="text-sm font-semibold text-slate-700">Exclude absent</p>
      <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
        {students.map(s => {
          const excluded = picker.excludedStudentIds.includes(s.id);
          return <button key={s.id} type="button" disabled={busy} aria-pressed={excluded} data-exclusion="true" onClick={() => void onCommand({type:"SET_PICKER_EXCLUDED", excludedStudentIds:excluded ? picker.excludedStudentIds.filter(id => id !== s.id) : [...picker.excludedStudentIds, s.id]})}>{excluded ? "Excluded: " : ""}{s.name}</button>;
        })}
      </div>
    </div>}
    {picker.history.length > 0 && <details><summary className="cursor-pointer py-2 text-sm font-semibold">Recent picks</summary><ul className="max-h-24 space-y-1 overflow-y-auto text-sm text-slate-600">
      {picker.history.slice(0,8).map((h,i) => <li key={`${h.at}-${i}`}>{h.studentIds.map(nameOf).join(", ")}</li>)}
    </ul></details>}
  </ToolkitPanel>;
}
