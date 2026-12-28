'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ChevronDown, Palette } from 'lucide-react';
import { ResourcePicker } from './ResourcePicker';
import { ResourceWorkspace } from './ResourceWorkspace';
import { CompactPresentationPopover } from './CompactPresentationPopover';
import { usePresentationTheme } from './usePresentationTheme';
import { TeacherThemeControls } from '@/components/teacher/TeacherThemeControls';
import { teacherThemeStore } from '@/lib/teacher-theme';
import type { ResourceKind } from '@/lib/classroom-resources/model';

const titleButton = 'presentation-theme-button inline-flex min-h-9 min-w-0 max-w-[min(23rem,45vw)] items-center gap-2 rounded-lg border px-3 text-left text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-60';

function WorkspaceBack({ pending, fromCreate = false }: { pending: boolean; fromCreate?: boolean }) {
  const label = fromCreate ? "Back to Create activity" : "Back to teacher dashboard";
  return <div className="flex shrink-0 items-center gap-2">
    {pending ? <button disabled aria-label={label+" (saving)"} className="presentation-theme-muted inline-flex h-9 w-9 items-center justify-center rounded-md text-white/50"><ArrowLeft size={18}/></button> :
      <Link href={fromCreate ? "/teacher/beta/create" : "/teacher"} aria-label={label} title={label} className="presentation-theme-button inline-flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"><ArrowLeft size={18}/></Link>}
    <span className="presentation-theme-text hidden whitespace-nowrap font-bold tracking-tight text-white sm:inline">WeKnow <span className="presentation-theme-accent text-teal-300">English</span></span>
  </div>;
}

function WorkspaceThemeMenu() {
  const [open, setOpen] = useState(false);
  const { selection } = usePresentationTheme();
  return <CompactPresentationPopover label="Theme settings" open={open} onOpenChange={setOpen} width={340}
    triggerClassName="presentation-theme-button inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border focus-visible:outline-2 disabled:opacity-40"
    trigger={<Palette size={17} aria-hidden/>}>
    <div className="space-y-2 p-1">
      <h2 className="presentation-theme-text text-sm font-semibold">Workspace theme</h2>
      <TeacherThemeControls compact value={selection} onChange={teacherThemeStore.persist}/>
    </div>
  </CompactPresentationPopover>;
}

export function ResourceLibrary({ initialKind = null }: { initialKind?: ResourceKind | null }) {
  const { selection, vars } = usePresentationTheme();
  const [id, setId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const choose = async (next: string) => { if (!pending) { setId(next); setPickerOpen(false); } };
  return <main data-presentation-chrome data-presentation-mode={selection.mode} data-presentation-tint={selection.tint} style={vars} className="presentation-workspace-shell flex h-dvh min-h-0 min-w-0 flex-col overflow-hidden bg-slate-100 text-slate-900" aria-label="Classroom activity preparation">
    {id ? <ResourceWorkspace key={id} id={id} host onPending={setPending} preparation
      headerStart={<WorkspaceBack pending={pending} fromCreate={Boolean(initialKind)} />} headerEnd={<WorkspaceThemeMenu/>}
      titleControl={title => <CompactPresentationPopover label="Choose saved classroom activity" open={pickerOpen} onOpenChange={setPickerOpen} disabled={pending}
        trigger={<><span className="min-w-0 flex-1 truncate">{title}</span><ChevronDown size={16} className="shrink-0"/></>}
        triggerClassName={titleButton} width={360}>
        <div className="presentation-resource-picker space-y-2 p-1">
          <h2 className="font-semibold">Classroom activities</h2>
          <p className="presentation-theme-muted text-xs text-slate-600">Create or open a saved document or presentation.</p>
          <ResourcePicker disabled={pending} onSelect={choose}/>
        </div>
      </CompactPresentationPopover>} /> : <>
      <header data-preparation-header className="presentation-header flex min-h-12 shrink-0 items-center gap-3 border-b border-slate-700 bg-slate-800 px-3 py-1.5 text-white">
        <WorkspaceBack pending={false} fromCreate={Boolean(initialKind)}/><span className="presentation-theme-divider min-w-0 flex-1 truncate border-l border-white/20 pl-3 text-sm font-semibold">Classroom activities</span><WorkspaceThemeMenu/>
      </header>
      <section className="flex flex-1 items-center justify-center overflow-auto p-4">
        <div className="presentation-library-card presentation-resource-picker w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h1 className="presentation-theme-text text-xl font-bold text-slate-900">Prepare for class</h1>
          <p className="presentation-theme-muted mb-4 mt-1 text-sm text-slate-600">Create or open a document or presentation. Your saved work is ready to launch from the classroom.</p>
          <ResourcePicker initialKind={initialKind} onSelect={choose}/>
        </div>
      </section>
    </>}
  </main>;
}
