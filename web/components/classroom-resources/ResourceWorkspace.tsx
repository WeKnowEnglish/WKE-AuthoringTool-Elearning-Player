'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState, type ReactNode } from 'react';
import type * as Y from 'yjs';
import { ChevronLeft, ChevronRight, Plus, Pencil, Eye, Trash2, Download } from 'lucide-react';
import { presentationElementsForSlide } from '@/lib/learning-tracks/presentation-elements';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';
import { blankSlide } from '@/lib/classroom-resources/model';
import { useResourceDocument } from '@/lib/classroom-resources/client';
import { ClassroomPageInk } from '@/components/virtual-classroom/ClassroomPageInk';

const WritingEditor = dynamic(() => import('./SharedWritingEditor').then(module => module.SharedWritingEditor), { ssr: false });
const SlideEditor = dynamic(() => import('@/components/teacher/activity-builder/PresentationSlideCanvasEditor').then(module => module.PresentationSlideCanvasEditor), { ssr: false });
const button = 'inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-800 disabled:opacity-40';

export function ResourceWorkspace({ id, roomId, host, slideIndex = 0, onSlide, onPending, actions }: {
  id: string; roomId?: string; host: boolean; slideIndex?: number;
  onSlide?: (index: number) => Promise<void>; onPending?: (pending: boolean) => void;
  actions?: ReactNode;
}) {
  const { loaded, error, status } = useResourceDocument(id, roomId, onPending);
  const download = () => {
    if (!loaded) return;
    const content = loaded.resource.kind === 'document'
      ? loaded.doc.getXmlFragment('document').toString()
      : JSON.stringify([...loaded.doc.getMap('slides').values()], null, 2);
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
    const anchor = document.createElement('a'); anchor.href = url;
    anchor.download = loaded.resource.kind === 'document' ? 'class-document.xml' : 'class-presentation.json'; anchor.click();
    URL.revokeObjectURL(url);
  };
  const header = <>
      <h2 className="max-w-48 truncate text-sm font-bold text-slate-900">{loaded?.resource.title || 'Classroom activity'}</h2>
      <div className="flex items-center gap-2"><span role="status" className="text-xs text-slate-600">{status}</span>
        <button type="button" title="Download a copy" aria-label="Download a copy" className={button} onClick={download} disabled={!loaded}><Download size={16} /></button>{actions}</div>
    </>;
  return <section aria-label="Classroom activity" className="flex min-h-0 min-w-0 flex-1 flex-col">
    {loaded?.resource.kind !== 'presentation' ? <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 p-2">{header}</div> : null}
    {error ? <p role="alert" className="mx-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{error} Keep this page open while it retries, or download a copy.</p> : null}
    {loaded ? loaded.resource.kind === 'document'
      ? <div className="min-h-0 flex-1 overflow-auto p-2"><WritingEditor doc={loaded.doc} editable={loaded.editable} /></div>
      : <SlideDeck resourceId={id} doc={loaded.doc} editable={host && loaded.editable} slideIndex={slideIndex} onSlide={onSlide} header={header} /> : null}
  </section>;
}

function SlideDeck({ resourceId, doc, editable, slideIndex, onSlide, header }: { resourceId: string; doc: Y.Doc; editable: boolean; slideIndex: number; onSlide?: (index: number) => Promise<void>; header: ReactNode }) {
  const [slides, setSlides] = useState<LearningTrackPresentationSlide[]>([]);
  const [editing, setEditing] = useState(!onSlide);
  const [localIndex, setLocalIndex] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const map = doc.getMap<LearningTrackPresentationSlide>('slides');
    const refresh = () => setSlides([...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, slide]) => slide));
    refresh(); map.observe(refresh); return () => map.unobserve(refresh);
  }, [doc]);
  const index = Math.max(0, Math.min(onSlide ? slideIndex : localIndex, slides.length - 1));
  const slide = slides[index];
  const navigate = async (next: number) => {
    setBusy(true); setError('');
    try { if (onSlide) await onSlide(next); else setLocalIndex(next); }
    catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  };
  return <div className="flex min-h-0 min-w-0 flex-1 flex-col">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 p-2">
    {header}
    {editable ? <div role="toolbar" aria-label="Presentation tools" className="flex flex-wrap items-center justify-center gap-1">
      <button className={button} type="button" title="Previous slide" aria-label="Previous slide" disabled={busy || index === 0} onClick={() => void navigate(index - 1)}><ChevronLeft size={17} /></button>
      <span className="px-2 text-xs tabular-nums">{index + 1} / {slides.length}</span>
      <button className={button} type="button" title="Next slide" aria-label="Next slide" disabled={busy || index >= slides.length - 1} onClick={() => void navigate(index + 1)}><ChevronRight size={17} /></button>
      <button className={button} type="button" title={editing ? 'Preview slide' : 'Edit slide'} aria-label={editing ? 'Preview slide' : 'Edit slide'} onClick={() => setEditing(!editing)}>{editing ? <Eye size={17} /> : <Pencil size={17} />}</button>
      <button className={button} type="button" title="Add slide" aria-label="Add slide" disabled={slides.length >= 100 || busy} onClick={() => { const next = blankSlide(); doc.getMap('slides').set(next.id, next); setEditing(true); void navigate(slides.length); }}><Plus size={17} /></button>
      <button className={button} type="button" title="Delete slide" aria-label="Delete slide" disabled={slides.length <= 1 || busy} onClick={() => { if (slide) doc.getMap('slides').delete(slide.id); }}><Trash2 size={17} /></button>
    </div> : null}
    </div>
    {error ? <p role="alert" className="p-2 text-sm text-red-800">{error}</p> : null}
    {slide && editing && editable ? <div className="min-h-0 flex-1 overflow-hidden"><ClassroomPageInk hidden pageKey={`resource:${resourceId}:${slide.id}`} /><SlideEditor key={slide.id} slide={slide} onChange={value => doc.getMap('slides').set(value.id, value)} /></div>
      : slide ? <SlideSurface slide={slide} pageKey={`resource:${resourceId}:${slide.id}`} /> : <p role="status" className="p-4">Opening slides…</p>}
  </div>;
}

function SlideSurface({ slide, pageKey }: { slide: LearningTrackPresentationSlide; pageKey: string }) {
  return <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2" style={{ containerType: 'size' }}>
    <div aria-label="Presented slide" className="relative aspect-video max-w-5xl overflow-hidden rounded-lg border border-slate-200 shadow-sm" style={{ backgroundColor: slide.backgroundColor, containerType: 'inline-size', width: 'max(0px, min(calc(100cqw - 1rem), calc((100cqh - 1rem) * 16 / 9)))' }}>
      {presentationElementsForSlide(slide).map(element => <div key={element.id} className="absolute" style={{ left: `${element.xPercent}%`, top: `${element.yPercent}%`, width: `${element.widthPercent}%`, height: `${element.heightPercent}%`, zIndex: 10 + element.zIndex }}>
        {element.kind === 'text' ? <div className={`flex h-full items-center justify-center overflow-auto whitespace-pre-wrap break-words rounded-md p-2 text-center font-semibold ${element.showCard ? 'border-2 border-slate-600/40 bg-white/90 shadow-md' : ''}`}
          style={{ color: element.textColor, fontSize: `clamp(12px, calc(${element.textSizePx} * 100cqw / 960), ${element.textSizePx}px)`, lineHeight: 1.2 }}>{element.text}</div>
          : <div className="h-full w-full" style={{ backgroundColor: element.fillColor, borderRadius: element.shape === 'ellipse' ? '9999px' : '.5rem' }} />}
      </div>)}
      <ClassroomPageInk pageKey={pageKey} />
    </div>
  </div>;
}
