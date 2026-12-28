'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type * as Y from 'yjs';
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown, Plus, Pencil, Eye, Trash2, Download, Copy, GripVertical } from 'lucide-react';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';
import { appendSlide, orderedSlides, reorderSlide, removeSlide, slideIndexFor } from '@/lib/classroom-resources/deck';
import { useResourceDocument } from '@/lib/classroom-resources/client';
import { ClassroomPageInk } from '@/components/virtual-classroom/ClassroomPageInk';
import { PresentationSlideSurface } from './PresentationSlideSurface';
import { CompactPresentationPopover } from './CompactPresentationPopover';
import { usePresentationTheme } from './usePresentationTheme';

const WritingEditor = dynamic(() => import('./SharedWritingEditor').then(module => module.SharedWritingEditor), { ssr: false });
const SlideEditor = dynamic(() => import('@/components/teacher/activity-builder/PresentationSlideCanvasEditor').then(module => module.PresentationSlideCanvasEditor), { ssr: false });
const button = 'presentation-theme-button inline-flex min-h-8 min-w-8 items-center justify-center rounded-md border border-slate-300 px-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-500 disabled:opacity-40';
const darkButton = 'presentation-theme-button inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-white/20 bg-white/10 px-2 text-xs font-medium text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-40';
const headerClass = (preparation: boolean) => 'presentation-header flex shrink-0 flex-wrap items-center gap-1.5 px-2 py-1.5 ' + (preparation ? 'min-h-12 border-b border-slate-700 bg-slate-800 text-white' : 'border-b border-slate-200 bg-white text-slate-800');

export function ResourceWorkspace({ id, roomId, host, slideIndex = 0, slideId, slideContentRevision = 0, onSlide, onPending, actions, preparation = false, headerStart, headerEnd, titleControl }: {
  id: string; roomId?: string; host: boolean; slideIndex?: number; slideId?: string | null; slideContentRevision?: number;
  onSlide?: (index: number, targetId?: string) => Promise<void>; onPending?: (pending: boolean) => void;
  actions?: ReactNode; preparation?: boolean; headerStart?: ReactNode; headerEnd?: ReactNode; titleControl?: (title: string) => ReactNode;
}) {
  const { selection, vars } = usePresentationTheme();
  const { loaded, error, status, revision } = useResourceDocument(id, roomId, onPending);
  const download = () => {
    if (!loaded) return;
    const content = loaded.resource.kind === 'document'
      ? loaded.doc.getXmlFragment('document').toString()
      : JSON.stringify(orderedSlides(loaded.doc), null, 2);
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
    const anchor = document.createElement('a'); anchor.href = url;
    anchor.download = loaded.resource.kind === 'document' ? 'class-document.xml' : 'class-presentation.json'; anchor.click();
    URL.revokeObjectURL(url);
  };
  const title = loaded?.resource.title || 'Classroom activity';
  const themed = host && (preparation || loaded?.resource.kind === 'presentation');
  const header = <>
      <div className="flex min-w-[min(12rem,100%)] flex-1 items-center gap-2">
        {headerStart}
        {titleControl ? <><h2 className="sr-only">{title}</h2>{titleControl(title)}</> : <h2 className="min-w-0 max-w-48 truncate text-sm font-bold">{title}</h2>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {headerEnd}<span role="status" title={status} className={'presentation-theme-muted flex items-center gap-1 whitespace-nowrap text-xs ' + (preparation ? 'text-white/90' : 'text-slate-600')}>
          <span aria-hidden className={'h-2 w-2 rounded-full ' + (status === 'Saved' ? 'bg-emerald-400' : status === 'Saving…' ? 'bg-amber-400' : 'bg-slate-400')}/>{status}</span>
        <button type="button" title="Download a copy" aria-label="Download a copy" className={preparation ? darkButton : button} onClick={download} disabled={!loaded}><Download size={15} /></button>{actions}
      </div>
    </>;
  return <section aria-label="Classroom activity" data-presentation-chrome={themed || undefined} data-presentation-mode={themed ? selection.mode : undefined} data-presentation-tint={themed ? selection.tint : undefined} style={themed ? vars : undefined} className="flex min-h-0 min-w-0 flex-1 flex-col">
    {loaded?.resource.kind !== 'presentation' ? <header data-preparation-header={preparation || undefined} className={headerClass(preparation)}>{header}</header> : null}
    {error ? <p role="alert" className="presentation-warning mx-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{error} Keep this page open while it retries, or download a copy.</p> : null}
    {loaded ? loaded.resource.kind === 'document'
      ? <div className="min-h-0 flex-1 overflow-auto p-2"><WritingEditor doc={loaded.doc} editable={loaded.editable} /></div>
      : <SlideDeck resourceId={id} doc={loaded.doc} editable={host && loaded.editable} slideIndex={slideIndex} slideId={slideId} slideContentRevision={slideContentRevision}
          contentRevision={revision} status={status} onSlide={onSlide} header={header} preparation={preparation} /> : null}
  </section>;
}

export function SlideDeck({ resourceId, doc, editable, slideIndex, slideId, slideContentRevision, contentRevision, status, onSlide, header, preparation = false }: {
  resourceId: string; doc: Y.Doc; editable: boolean; slideIndex: number; slideId?: string | null; slideContentRevision: number;
  contentRevision: number; status: string; onSlide?: (index: number, targetId?: string) => Promise<void>; header: ReactNode; preparation?: boolean;
}) {
  const [slides, setSlides] = useState<LearningTrackPresentationSlide[]>([]);
  const [editing, setEditing] = useState(!onSlide);
  const [localId, setLocalId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const dragId = useRef<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  useEffect(() => {
    const refresh = () => setSlides(orderedSlides(doc));
    refresh(); doc.on('afterTransaction', refresh); return () => doc.off('afterTransaction', refresh);
  }, [doc]);

  const activeId = pendingId ?? (onSlide ? slideId : localId);
  const index = slideIndexFor(slides, activeId, onSlide ? slideIndex : 0);
  // A navigation command for a newly saved slide can reach the learner before
  // the corresponding content poll. Do not briefly display an unrelated slide.
  const awaitingContent = Boolean(slideId && !pendingId && !slides.some(s => s.id === slideId) && contentRevision < slideContentRevision);
  const slide = awaitingContent ? undefined : slides[index];
  const locked = busy || Boolean(pendingId);
  const navigate = useCallback(async (targetId: string) => {
    if (busyRef.current) return;
    const next = orderedSlides(doc).findIndex(entry => entry.id === targetId);
    if (next < 0) { setError('That slide has been removed. Choose another slide.'); return; }
    busyRef.current = true; setBusy(true); setError(''); setConfirmDelete(null); setRenaming(null);
    try { if (onSlide) await onSlide(next, targetId); else setLocalId(targetId); }
    catch (cause) { setError((cause as Error).message); }
    finally { busyRef.current = false; setBusy(false); }
  }, [doc, onSlide]);

  // The server validates ID against the persisted deck. Wait for the exact
  // resource save acknowledgement before presenting a new/duplicated slide.
  useEffect(() => {
    if (!pendingId || status !== 'Saved' || busyRef.current) return;
    const id = pendingId;
    void navigate(id).finally(() => setPendingId(value => value === id ? null : value));
  }, [pendingId, status, navigate]);

  // Legacy rows do not have an ID yet. The active host can safely pin the
  // first observed slide; after an externally deleted slide, it pins the
  // adjacent fallback. Keep that recovery out of the learner's controls.
  const lastRecovery = useRef<string | null>(null);
  useEffect(() => {
    if (!editable || !onSlide || !slide || pendingId || status !== 'Saved' || busyRef.current || slide.id === slideId) {
      if (slide && slide.id === slideId) lastRecovery.current = null;
      return;
    }
    const key = String(slideId) + ':' + slide.id;
    if (lastRecovery.current === key) return;
    lastRecovery.current = key;
    void navigate(slide.id);
  }, [editable, onSlide, slide, pendingId, status, slideId, navigate]);

  const chooseNew = (id: string) => {
    if (onSlide) setPendingId(id);
    else setLocalId(id);
  };
  const structuralEdit = async (edit: () => void) => {
    if (!editable || locked || !slide || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError('');
    try {
      // A room opened by old code may not yet have its active identity pinned.
      // Do that before mutating order; leave the deck untouched if it fails.
      if (onSlide && !slideId) await onSlide(index, slide.id);
      if (!onSlide) setLocalId(slide.id);
      edit();
    } catch (cause) { setError((cause as Error).message); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const add = (duplicate = false) => void structuralEdit(() => {
    const current = doc.getMap<LearningTrackPresentationSlide>('slides').get(slide!.id);
    const next = appendSlide(doc, slide!.id, duplicate ? current : undefined);
    if (!next) return;
    setEditing(true);
    chooseNew(next.id);
  });
  const move = (id: string, next: number) => void structuralEdit(() => { reorderSlide(doc, id, next); });
  const remove = () => void structuralEdit(() => {
    const next = removeSlide(doc, slide!.id);
    setConfirmDelete(null);
    if (next) chooseNew(next);
  });
  const rename = () => {
    if (!renaming) return;
    const title = renaming.title.trim();
    const current = doc.getMap<LearningTrackPresentationSlide>('slides').get(renaming.id);
    setRenaming(null);
    if (title && current && title !== current.title) doc.getMap('slides').set(current.id, { ...current, title });
  };
  return <div className="flex min-h-0 min-w-0 flex-1 flex-col">
    <header data-preparation-header={preparation || undefined} className={headerClass(preparation)}>
      {header}
      {editable ? <div role="toolbar" aria-label="Presentation tools" className="presentation-theme-divider ml-auto flex basis-full shrink-0 items-center justify-end gap-1 border-t border-slate-400/20 pt-1 sm:basis-auto sm:border-l sm:border-t-0 sm:pl-1.5 sm:pt-0">
        <button className={preparation ? darkButton : button} type="button" title="Previous slide" aria-label="Previous slide" disabled={locked || index === 0} onClick={() => void navigate(slides[index - 1].id)}><ChevronLeft size={17} /></button>
        <span className="px-1 text-xs font-semibold tabular-nums" aria-live="polite">{slides.length ? index + 1 : 0} / {slides.length}</span>
        <button className={preparation ? darkButton : button} type="button" title="Next slide" aria-label="Next slide" disabled={locked || index >= slides.length - 1} onClick={() => void navigate(slides[index + 1].id)}><ChevronRight size={17} /></button>
        <button className={button + ' presentation-theme-primary gap-1 px-2'} type="button" title={editing ? 'Preview slide' : 'Edit slide'} aria-label={editing ? 'Preview slide' : 'Edit slide'} onClick={() => setEditing(!editing)}>{editing ? <><Eye size={16} /><span>Preview</span></> : <><Pencil size={16} /><span>Edit</span></>}</button>
      </div> : null}
    </header>
    {error ? <p role="alert" className="presentation-error px-2 text-sm text-red-800">{error}</p> : null}
    {confirmDelete === slide?.id && slide ? <div role="alertdialog" aria-label="Delete slide confirmation" className="presentation-error mx-2 flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2 text-sm">
      Delete “{slide.title}” and select the adjacent slide?
      <button type="button" className={button} onClick={() => setConfirmDelete(null)}>Cancel</button>
      <button type="button" className={button} disabled={locked} onClick={remove}>Delete this slide</button>
    </div> : null}
    <div className="flex min-h-0 min-w-0 flex-1 flex-col md:landscape:flex-row">
      {editable && editing ? <nav className="presentation-rail flex max-h-[8.5rem] shrink-0 flex-col overflow-hidden border-b border-slate-200 bg-slate-50 p-1.5 md:landscape:max-h-none md:landscape:w-44 md:landscape:border-b-0 md:landscape:border-r" aria-label="Slide navigator">
        <div role="toolbar" aria-label="Manage slides" className="mb-1 flex shrink-0 flex-wrap items-center justify-center gap-0.5">
          <button className={button+' md:landscape:!min-w-6 md:landscape:!px-1'} type="button" title="Add slide" aria-label="Add slide" disabled={!slide || slides.length >= 100 || locked} onClick={() => add()}><Plus size={15}/></button>
          <button className={button+' md:landscape:!min-w-6 md:landscape:!px-1'} type="button" title="Duplicate slide" aria-label="Duplicate slide" disabled={!slide || slides.length >= 100 || locked} onClick={() => add(true)}><Copy size={15}/></button>
          <button className={button+' md:landscape:!min-w-6 md:landscape:!px-1'} type="button" title="Move slide earlier" aria-label="Move slide earlier" disabled={!slide || index === 0 || locked} onClick={() => move(slide!.id,index - 1)}><ArrowUp size={15}/></button>
          <button className={button+' md:landscape:!min-w-6 md:landscape:!px-1'} type="button" title="Move slide later" aria-label="Move slide later" disabled={!slide || index >= slides.length - 1 || locked} onClick={() => move(slide!.id,index + 1)}><ArrowDown size={15}/></button>
          <button className={button+' md:landscape:!min-w-6 md:landscape:!px-1'} type="button" title="Delete slide" aria-label="Delete slide" disabled={slides.length <= 1 || locked} onClick={() => setConfirmDelete(slide?.id ?? null)}><Trash2 size={15}/></button>
          {slide ? <CompactPresentationPopover label="Rename slide" open={renaming?.id === slide.id} disabled={locked}
            trigger={<Pencil size={15}/>} triggerClassName={button+' md:landscape:!min-w-6 md:landscape:!px-1'}
            onOpenChange={open => setRenaming(open ? { id: slide.id, title: slide.title } : null)}>
            <form className="space-y-2" onSubmit={event => {event.preventDefault(); rename();}}>
              <label className="block text-sm font-semibold" htmlFor="presentation-slide-name">Slide name</label>
              <input id="presentation-slide-name" maxLength={160} className="h-9 w-full rounded border border-slate-300 px-2 text-sm"
                value={renaming?.id === slide.id ? renaming.title : slide.title}
                onChange={event => setRenaming({id:slide.id,title:event.target.value})}/>
              <div className="flex justify-end gap-2"><button type="button" className={button} onClick={()=>setRenaming(null)}>Cancel</button><button type="submit" className={button} disabled={!renaming?.title.trim()}>Save name</button></div>
            </form>
          </CompactPresentationPopover> : null}
        </div>
        <ol className="flex min-h-0 flex-1 gap-1.5 overflow-auto md:landscape:flex-col" onKeyDown={event => {
          if (!slide || locked || (event.target as HTMLElement).closest('input')) return;
          const key = event.key;
          if (event.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
            event.preventDefault(); move(slide.id, index + (key === 'ArrowUp' ? -1 : 1)); return;
          }
          if (!['Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
          event.preventDefault();
          const next = key === 'Home' ? 0 : key === 'End' ? slides.length - 1 : Math.min(slides.length - 1, Math.max(0, index + (key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1)));
          if (slides[next]) void navigate(slides[next].id);
        }}>
          {slides.map((entry, position) => <li key={entry.id} draggable={!locked} data-active={entry.id===slide?.id} data-drop={dropId===entry.id} className={`presentation-thumbnail w-24 shrink-0 rounded-md md:landscape:w-full`}
            onDragStart={event => { dragId.current = entry.id; event.dataTransfer.setData('text/plain', entry.id); event.dataTransfer.effectAllowed = 'move'; }}
            onDragEnd={() => { dragId.current = null; setDropId(null); }}
            onDragOver={event => { if (!locked && dragId.current) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDropId(entry.id); } }}
            onDrop={event => { event.preventDefault(); const id = dragId.current; dragId.current = null; setDropId(null); if (id) move(id, position); }}>
            <button type="button" disabled={locked} aria-current={entry.id === slide?.id ? 'page' : undefined} aria-label={`Slide ${position + 1}: ${entry.title}`}
              className={`presentation-thumbnail-button w-full rounded-md p-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-sky-600 ${entry.id === slide?.id ? 'border-2' : 'border-2 border-transparent'}`}
              onClick={() => { setConfirmDelete(null); void navigate(entry.id); }}>
              <PresentationSlideSurface slide={entry} thumbnail />
              <span className="presentation-theme-muted mt-1 flex items-center gap-1 text-slate-700"><GripVertical size={12} aria-hidden /> <span className="shrink-0">{position + 1}.</span> <span className="truncate">{entry.title}</span></span>
            </button>
          </li>)}
        </ol>
      </nav> : null}
      <div className="presentation-stage-surround flex min-h-0 min-w-0 flex-1 flex-col">
        {slide && editing && editable ? <div className="min-h-0 flex-1 overflow-hidden"><ClassroomPageInk hidden pageKey={`resource:${resourceId}:${slide.id}`} /><SlideEditor key={slide.id} slide={slide} onChange={value => doc.getMap('slides').set(value.id, value)} /></div>
          : slide ? <PresentationSlideSurface slide={slide}><ClassroomPageInk pageKey={`resource:${resourceId}:${slide.id}`} /></PresentationSlideSurface> : <p role="status" className="p-4">Opening slides…</p>}
      </div>
    </div>
  </div>;
}
