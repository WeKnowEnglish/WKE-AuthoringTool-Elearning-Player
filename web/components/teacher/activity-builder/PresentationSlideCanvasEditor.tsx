"use client";

import { lazy, Suspense, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, Bold, Copy, ImagePlus, Italic, Pencil, Redo2, Trash2, Type, Square, Circle, Undo2, AlignLeft, AlignCenter, AlignRight, AlignStartVertical, AlignCenterVertical, AlignEndVertical, Grid2X2, ChevronDown, SlidersHorizontal } from "lucide-react";
import {
  alignPresentationElements, clampPresentationElement, createPresentationImageElement,
  createPresentationShapeElement, createPresentationTextElement, distributePresentationElements,
  duplicatePresentationElements, isLessonMediaImageUrl, movePresentationElements,
  presentationElementsForSlide, type PresentationAlignment,
} from "@/lib/learning-tracks/presentation-elements";
import type { LearningTrackPresentationElement, LearningTrackPresentationSlide } from "@/lib/learning-tracks/composition-types";
import { PresentationElementContent } from "./PresentationElementContent";
import { CompactPresentationPopover } from "@/components/classroom-resources/CompactPresentationPopover";
import { usePresentationTheme } from "@/components/classroom-resources/usePresentationTheme";

type Element = LearningTrackPresentationElement;
type DragSession = {
  pointerId: number; mode: "move" | "resize"; element: Element; elements: Element[];
  ids: Set<string>; startClientX: number; startClientY: number; moved: boolean; latest: Element[];
};
type History = { past: LearningTrackPresentationSlide[]; future: LearningTrackPresentationSlide[] };
const tag = "presentation-theme-button inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md border border-slate-300 px-2 text-xs text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-40 aria-pressed:bg-sky-100";
const MediaModal = lazy(() => import('@/components/teacher/media/TeacherMediaLibraryModal').then(m => ({ default: m.TeacherMediaLibraryModal })));
const clone = <T,>(value: T): T => structuredClone(value);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const limit = 100;

function InlineText({ text, onChange, onFinish }: { text: string; onChange: (value: string) => void; onFinish: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;
    input.focus(); input.setSelectionRange(input.value.length, input.value.length);
  }, []);
  useLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;
    const fit = () => {
      input.style.height = '0px';
      input.style.height = String(Math.min(input.scrollHeight, input.parentElement?.clientHeight ?? input.scrollHeight)) + 'px';
    };
    fit();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (input.parentElement) observer?.observe(input.parentElement);
    return () => observer?.disconnect();
  }, [text]);
  return <textarea ref={ref} aria-label="Edit text on slide" maxLength={10000} value={text}
    className="block max-h-full w-full resize-none border-0 bg-transparent p-0 outline-none"
    style={{ font: 'inherit', color: 'inherit', lineHeight: 'inherit', textAlign: 'inherit' }}
    onPointerDown={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}
    onChange={event => onChange(event.target.value)} onBlur={onFinish}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape' || event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault(); onFinish(); ref.current?.closest<HTMLElement>('[data-slide-object]')?.focus();
      }
    }} />;
}
function SizeTag({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState({ source: value, text: String(value) });
  return <input aria-label="Text size" title="Text size" type="number" min={10} max={128}
    className={tag + ' w-16'} value={draft.source === value ? draft.text : String(value)}
    onChange={event => {
      const text = event.target.value, next = Number(text);
      setDraft({ source: value, text });
      if (text && next >= 10 && next <= 128) onChange(next);
    }} onBlur={event => {
      const next = Math.min(128, Math.max(10, Number(event.target.value) || 10));
      setDraft({ source: next, text: String(next) }); onChange(next);
    }} />;
}

export function PresentationSlideCanvasEditor({ slide, onChange }: {
  slide: LearningTrackPresentationSlide; onChange: (slide: LearningTrackPresentationSlide) => void;
}) {
  const { selection: theme, vars: themeVars } = usePresentationTheme();
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const current = useRef(slide);
  const published = useRef<string | null>(null);
  const propRef = useRef(slide);
  const history = useRef<History>({ past: [], future: [] });
  const textStart = useRef<LearningTrackPresentationSlide | null>(null);
  const [historyAvailability, setHistoryAvailability] = useState({ undo: false, redo: false });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ elements: Element[]; guideX: number | null; guideY: number | null } | null>(null);
  const clickAfterDrag = useRef(false);
  const [snap, setSnap] = useState(true);
  const [menu, setMenu] = useState<"shape" | "format" | "align" | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const mediaOwner = useId();
  const alive = useRef(true);
  const openedPicker = useRef(false);
  const elements = useMemo(() => presentationElementsForSlide(slide), [slide]);
  const shown = preview?.elements ?? elements;
  const selection = shown.filter(e => selectedIds.has(e.id));
  const selected = selection.length === 1 ? selection[0] : undefined;
  const activeIds = new Set(selection.map(e => e.id));
  // If another owner tab writes the same slide, don't let stale undo replace
  // their content. Remote data and provider revisions are never ignored.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (openedPicker.current) void import('@/components/teacher/media/teacherMediaLibraryShared').then(m => {
        if (m.teacherMediaLibrarySnapshot().ownerId === mediaOwner) m.closeTeacherMediaLibrary();
      }).catch(() => {});
    };
  }, [mediaOwner]);
  useLayoutEffect(() => {
    if (propRef.current === slide) return;
    propRef.current = slide;
    const serialized = JSON.stringify(slide);
    if (published.current !== serialized && !same(current.current, slide)) {
      history.current = { past: [], future: [] }; textStart.current = null;
      dragRef.current = null;
      setPreview(null); setHistoryAvailability({ undo:false, redo:false });
    }
    current.current = slide;
  }, [slide]);

  function historyChanged() { setHistoryAvailability({undo:history.current.past.length>0,redo:history.current.future.length>0}); }
  function pushPast(before: LearningTrackPresentationSlide) {
    history.current.past = [...history.current.past.slice(-49), clone(before)];
    history.current.future = []; historyChanged();
  }
  function publish(next: LearningTrackPresentationSlide) {
    current.current = next; published.current = JSON.stringify(next); onChange(next);
  }
  function commit(next: LearningTrackPresentationSlide, record = true) {
    if (same(current.current, next)) return;
    if (record) pushPast(current.current);
    publish(next);
  }
  function save(next: Element[], record = true) { commit({ ...current.current, elements: next }, record); }
  function currentElements() { return presentationElementsForSlide(current.current); }
  function patch(ids: ReadonlySet<string>, value: Partial<Element>, record = true) {
    save(currentElements().map(e => ids.has(e.id) ? clampPresentationElement({ ...e, ...value } as Element) : e), record);
  }
  function finishText() {
    const before = textStart.current;
    textStart.current = null;
    if (before && !same(before, current.current)) pushPast(before);
    setEditingId(null);
  }
  function startText(id: string) {
    if (textStart.current && editingId === id) return;
    if (textStart.current) finishText();
    textStart.current = clone(current.current);
    setMenu(null); setSelectedIds(new Set([id])); setEditingId(id);
  }
  function undo() {
    finishText();
    const before = history.current.past.pop();
    if (!before) return;
    history.current.future.push(clone(current.current)); publish(before);
    setSelectedIds(new Set()); setMenu(null); historyChanged();
  }
  function redo() {
    finishText();
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push(clone(current.current)); publish(next);
    setSelectedIds(new Set()); setMenu(null); historyChanged();
  }
  function select(id: string, toggle = false) {
    if (!toggle) setSelectedIds(new Set([id]));
    else {
      setSelectedIds(previous => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; });

    }
  }
  function add(kind: 'text' | 'rectangle' | 'ellipse') {
    finishText();
    const all = currentElements();
    if (all.length >= limit) return;
    const options = { zIndex: Math.min(1000, Math.max(0, ...all.map(e => e.zIndex)) + 1) };
    const element = kind === 'text' ? createPresentationTextElement(options) : createPresentationShapeElement(kind, options);
    save([...all, element]); select(element.id);
  }
  async function addImage() {
    finishText(); setNotice('');
    try {
      const { openTeacherMediaLibrary } = await import('@/components/teacher/media/teacherMediaLibraryShared');
      if (!alive.current) return;
      setMediaOpen(true); openedPicker.current = true;
      openTeacherMediaLibrary(mediaOwner, 'image', (imageUrl, detail) => {
        if (!alive.current) return;
        setMediaOpen(false);
        if (!detail?.mediaAssetId || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(detail.mediaAssetId) || !isLessonMediaImageUrl(imageUrl)) {
          setNotice('Choose an uploaded image from the lesson media library.'); return;
        }
        const all = currentElements();
        if (all.length >= limit) return;
        const element = createPresentationImageElement({ mediaAssetId: detail.mediaAssetId, imageUrl }, { zIndex: Math.min(1000, Math.max(0, ...all.map(e=>e.zIndex))+1) });
        save([...all, element]); select(element.id);
      });
    } catch { setNotice('Media library could not open. Try again.'); }
  }
  function remove() {
    finishText(); save(currentElements().filter(e => !selectedIds.has(e.id))); setSelectedIds(new Set()); setMenu(null);
  }
  function duplicate() {
    finishText();
    const result = duplicatePresentationElements(currentElements(), selectedIds);
    if (result.ids.size) { save(result.elements); setSelectedIds(result.ids); }
  }
  function beginDrag(event: PointerEvent<HTMLElement>, element: Element, mode: DragSession['mode']) {
    if (event.button !== 0 || editingId === element.id) return;
    if (event.shiftKey || event.ctrlKey || event.metaKey) { event.preventDefault(); return; }
    event.stopPropagation();
    const all = currentElements();
    const ids = mode === 'move' && selectedIds.has(element.id) ? new Set(activeIds) : new Set([element.id]);
    dragRef.current = { pointerId: event.pointerId, mode, element, elements: all, ids, startClientX: event.clientX, startClientY: event.clientY, moved: false, latest: all };
    event.currentTarget.focus(); setSelectedIds(ids); setEditingId(null); finishText();
    clickAfterDrag.current = false;
  }
  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current, canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startClientX, event.clientY - drag.startClientY) < 3) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!drag.moved) { drag.moved = true; canvas.setPointerCapture(event.pointerId); }
    event.preventDefault();
    const dx = (event.clientX - drag.startClientX) / rect.width * 100, dy = (event.clientY - drag.startClientY) / rect.height * 100;
    const result = drag.mode === 'move'
      ? movePresentationElements(drag.elements, drag.ids, dx, dy, snap && !event.altKey)
      : { elements: drag.elements.map(e => e.id === drag.element.id ? clampPresentationElement({ ...e, widthPercent: drag.element.widthPercent + dx, heightPercent: drag.element.heightPercent + dy }) : e), guideX: null, guideY: null };
    drag.latest = result.elements; setPreview(result);
  }
  function endDrag(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null; setPreview(null);
    if (drag.moved && !cancel) { save(drag.latest); clickAfterDrag.current = true; }
    if (canvasRef.current?.hasPointerCapture(event.pointerId)) canvasRef.current.releasePointerCapture(event.pointerId);
  }
  function arrange(alignment: PresentationAlignment) {
    finishText(); save(alignPresentationElements(currentElements(), selectedIds, alignment));
  }
  function distribute(axis: 'horizontal' | 'vertical') {
    finishText(); const all = currentElements(); const next = distributePresentationElements(all, selectedIds, axis);
    if (next === all) setNotice('Separate the selected objects a little before distributing.'); else { setNotice(''); save(next); }
  }

  return <div data-presentation-chrome data-presentation-mode={theme.mode} data-presentation-tint={theme.tint} style={themeVars} className="presentation-editor flex h-full min-h-0 min-w-0 flex-col bg-slate-100"
    onKeyDown={event => {
      if ((event.target as HTMLElement).closest('input, textarea, select')) return;
      const modifier = event.ctrlKey || event.metaKey;
      if (modifier && event.key.toLowerCase() === 'z') { event.preventDefault(); if(event.shiftKey) redo(); else undo(); return; }
      if (modifier && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); return; }
      if ((event.target as HTMLElement).closest('[role="toolbar"]')) return;
      if (modifier && event.key.toLowerCase() === 'a') { event.preventDefault(); setSelectedIds(new Set(currentElements().map(e=>e.id))); return; }
      if (modifier && event.key.toLowerCase() === 'd') { event.preventDefault(); duplicate(); return; }
      if (event.key === 'Escape') { setEditingId(null); setSelectedIds(new Set()); setMenu(null); setNotice(''); return; }
      if (!activeIds.size) return;
      if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(); }
      if ((event.key === 'Enter' || event.key === 'F2') && selected?.kind === 'text') { event.preventDefault(); startText(selected.id); }
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
        event.preventDefault(); const delta = event.shiftKey ? 5 : 1;
        save(movePresentationElements(currentElements(), selectedIds, event.key === 'ArrowLeft' ? -delta : event.key === 'ArrowRight' ? delta : 0, event.key === 'ArrowUp' ? -delta : event.key === 'ArrowDown' ? delta : 0).elements);
      }
    }}>
    <div className="presentation-toolstrip flex shrink-0 flex-wrap items-center justify-center gap-1 border-b border-slate-200 px-2 py-1.5" data-slide-editor-toolbar>
      <span className="sr-only" title="Shift-click to select multiple objects. Double-click text to edit. Arrow keys move selected objects.">{slide.title}</span>
      <div role="toolbar" aria-label="Insert slide objects" className="flex flex-wrap items-center justify-center gap-1">
        <button type="button" className={tag} disabled={!historyAvailability.undo} title="Undo (Ctrl+Z)" aria-label="Undo" onClick={undo}><Undo2 size={14}/></button>
        <button type="button" className={tag} disabled={!historyAvailability.redo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo" onClick={redo}><Redo2 size={14}/></button>
        <span className="presentation-theme-rule mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden/>
        <button type="button" className={tag} disabled={elements.length >= limit} onClick={()=>add('text')}><Type size={14}/>Text</button>
        <CompactPresentationPopover label="Insert shape" open={menu==='shape'} disabled={elements.length>=limit}
          onOpenChange={open=>setMenu(open?'shape':null)} triggerClassName={tag} width={180}
          trigger={<><Square size={14}/>Shape<ChevronDown size={12}/></>}>
          <div role="toolbar" aria-label="Shape choices" className="grid gap-1">
            <button type="button" className={tag+' justify-start'} onClick={()=>{add('rectangle');setMenu(null);}}><Square size={15}/>Rectangle</button>
            <button type="button" className={tag+' justify-start'} onClick={()=>{add('ellipse');setMenu(null);}}><Circle size={15}/>Circle</button>
          </div>
        </CompactPresentationPopover>
        <button type="button" className={tag} disabled={elements.length>=limit} onClick={()=>void addImage()}><ImagePlus size={14}/>Image</button>
        <input aria-label="Slide background color" title="Slide background color" type="color" className="h-8 w-9 rounded-md border border-slate-300 p-1" value={slide.backgroundColor} onChange={event=>commit({...current.current,backgroundColor:event.target.value})}/>
        <span className="presentation-theme-rule mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden/>
        <button type="button" className={tag} aria-pressed={snap} title="Snap to guides and grid (Alt to temporarily disable)" onClick={()=>setSnap(v=>!v)}><Grid2X2 size={14}/>Snap<span aria-hidden data-active={snap} className='presentation-snap-switch relative h-4 w-7 rounded-full'><span className={'presentation-snap-knob absolute top-0.5 h-3 w-3 rounded-full '+(snap?'right-0.5':'left-0.5')}/></span></button>
      </div>
      {selection.length && !editingId ? <div role="toolbar" aria-label="Selected object" className="presentation-theme-divider flex items-center justify-center gap-1 border-l border-slate-200 pl-1.5">
        <span className="presentation-theme-muted hidden text-xs text-slate-500 lg:inline">{selection.length>1?selection.length+' selected':'Selected'}</span>
        <CompactPresentationPopover label="Format selected object" open={menu==='format'} onOpenChange={open=>setMenu(open?'format':null)} triggerClassName={tag} width={324}
          trigger={<><SlidersHorizontal size={14}/>Format<ChevronDown size={12}/></>}>
          <div role="toolbar" aria-label="Object formatting" className="space-y-2">
            <div className="text-xs font-semibold">{selection.length>1?selection.length+' selected objects':'Format selected object'}</div>
            <div className="flex flex-wrap gap-1">
      {selected?.kind === 'text' ? <>
        <button type="button" className={tag} title="Edit text" aria-label="Edit text" onClick={() => startText(selected.id)}><Pencil size={14} /></button>
        <SizeTag key={selected.id} value={selected.textSizePx} onChange={textSizePx => patch(activeIds, { textSizePx })} />
        <input aria-label="Text color" title="Text color" type="color" className="h-8 w-9 rounded border border-slate-300 p-1" value={selected.textColor} onChange={event => patch(activeIds, { textColor: event.target.value })} />
        <button type="button" className={tag} title="Bold" aria-label="Bold" aria-pressed={selected.fontWeight === 'bold'} onClick={() => patch(activeIds, { fontWeight: selected.fontWeight === 'bold' ? 'normal' : 'bold' })}><Bold size={14} /></button>
        <button type="button" className={tag} title="Italic" aria-label="Italic" aria-pressed={selected.fontStyle === 'italic'} onClick={() => patch(activeIds, { fontStyle: selected.fontStyle === 'italic' ? 'normal' : 'italic' })}><Italic size={14} /></button>
        <select aria-label="Text alignment" title="Text alignment" className={tag} value={selected.textAlign ?? 'center'} onChange={event => patch(activeIds, { textAlign: event.target.value as 'left'|'center'|'right' })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select>
        <button type="button" className={tag} title="Readable card behind text" aria-label="Readable card behind text" aria-pressed={selected.showCard} onClick={() => patch(activeIds, { showCard: !selected.showCard })}>Card</button>
        <input aria-label="Text box fill" title="Text box fill" type="color" className="h-8 w-9 rounded border border-slate-300 p-1" value={selected.fillColor ?? '#ffffff'} onChange={event => patch(activeIds, { fillColor: event.target.value })} />
        {selected.fillColor ? <button type="button" className={tag} onClick={() => { const next = currentElements().map(e=> { if (e.id !== selected.id || e.kind !== 'text') return e; const next = { ...e }; delete next.fillColor; return next; }); save(next); }}>Clear fill</button> : null}
      </> : selected?.kind === 'shape' ? <>
        <select aria-label="Shape" className={tag + ' max-w-28'} value={selected.shape} onChange={event => patch(activeIds, { shape: event.target.value as 'rectangle' | 'ellipse' })}><option value="rectangle">Rectangle</option><option value="ellipse">Ellipse</option></select>
        <input aria-label="Fill color" title="Fill color" type="color" className="h-8 w-9 rounded border border-slate-300 p-1" value={selected.fillColor} onChange={event => patch(activeIds, { fillColor: event.target.value })} />
      </> : selected?.kind === 'image' ? <>
        <select aria-label="Image fit" className={tag} value={selected.imageFit} onChange={event => patch(activeIds, { imageFit: event.target.value as 'contain' | 'cover' })}><option value="contain">Fit image</option><option value="cover">Fill frame</option></select>
        <input aria-label="Image description" title="Image description (alt text)" className={tag+' w-32'} key={selected.id+'|'+selected.alt} defaultValue={selected.alt} maxLength={160} onBlur={event => patch(activeIds, { alt: event.target.value })}/>
      </> : null}
      {selected ? <>
        <input type="color" className="h-8 w-9 rounded border border-slate-300 p-1" title="Border color" aria-label="Border color" value={selected.borderColor ?? '#475569'} onChange={event => patch(activeIds, { borderColor: event.target.value, borderWidthPx: selected.borderWidthPx ?? 2 })} />
        <select className={tag} title="Border width" aria-label="Border width" value={selected.borderWidthPx == null ? 'default' : String(selected.borderWidthPx)} onChange={event => {
          if (event.target.value === 'default') { save(currentElements().map(e=>{ if(!activeIds.has(e.id)) return e; const next={...e}; delete next.borderWidthPx; delete next.borderColor; return next; })); }
          else patch(activeIds,{borderWidthPx:Number(event.target.value)});
        }}><option value="default">Border</option>{[0,1,2,4,6,8,12,16].map(v=><option key={v} value={v}>{v} px</option>)}</select>
        <select className={tag} title="Opacity" aria-label="Opacity" value={String(selected.opacity ?? 1)} onChange={event => patch(activeIds, { opacity:Number(event.target.value) })}>{[1,.9,.75,.5,.25,.1,0].map(v=><option value={v} key={v}>{Math.round(v*100)}%</option>)}</select>
      </> : null}
            </div>
            <div className="presentation-theme-divider flex flex-wrap gap-1 border-t border-slate-200 pt-2">
      <button type="button" className={tag} title="Send back" aria-label="Send back" disabled={!selected} onClick={() => selected && patch(activeIds, { zIndex: Math.max(-1000, selected.zIndex - 1) })}><ArrowDown size={14} /></button>
      <button type="button" className={tag} title="Bring forward" aria-label="Bring forward" disabled={!selected} onClick={() => selected && patch(activeIds, { zIndex: Math.min(1000, selected.zIndex + 1) })}><ArrowUp size={14} /></button>
      <button type="button" className={tag} title="Duplicate selected objects (Ctrl+D)" aria-label="Duplicate object" disabled={elements.length + selection.length > limit} onClick={duplicate}><Copy size={14} /></button>
      <button type="button" className={tag} title="Delete selected objects" aria-label="Delete object" onClick={remove}><Trash2 size={14} /></button>
            </div>
          </div>
        </CompactPresentationPopover>
        <CompactPresentationPopover label="Align" open={menu==='align'} onOpenChange={open=>setMenu(open?'align':null)} triggerClassName={tag} width={280}
          trigger={<>Align<ChevronDown size={12}/></>}>
          <div role="toolbar" aria-label="Alignment and spacing" className="grid grid-cols-3 gap-1.5">
      <span className="col-span-3 px-1 py-0.5 text-sm font-semibold">{selection.length === 1 ? 'Align to slide' : 'Align selected objects'}</span>
      {([['left','Left',AlignLeft],['center','Horizontal center',AlignCenter],['right','Right',AlignRight],['top','Top',AlignStartVertical],['middle','Vertical center',AlignCenterVertical],['bottom','Bottom',AlignEndVertical]] as const).map(([alignment,label,Icon])=><button key={alignment} type="button" className={tag} title={'Align '+label.toLowerCase()} aria-label={'Align '+label.toLowerCase()} onClick={()=>arrange(alignment)}><Icon size={14}/></button>)}
      <button type="button" className={tag+" col-span-3"} disabled={selection.length < 3} onClick={()=>distribute('horizontal')}>Space horizontally</button>
      <button type="button" className={tag+" col-span-3"} disabled={selection.length < 3} onClick={()=>distribute('vertical')}>Space vertically</button>
      <span className="presentation-theme-muted col-span-3 px-1 py-1 text-xs text-slate-500">Shift-click or Ctrl+A to select more</span>
          </div>
        </CompactPresentationPopover>
        <button type="button" className={tag} title="Duplicate selected objects (Ctrl+D)" aria-label="Duplicate objects shortcut" disabled={elements.length+selection.length>limit} onClick={duplicate}><Copy size={14}/></button>
        <button type="button" className={tag} title="Delete selected objects" aria-label="Delete objects shortcut" onClick={()=>{remove();setMenu(null);}}><Trash2 size={14}/></button>
      </div> : null}
    </div>
    {notice ? <p role="status" className="presentation-warning text-xs text-amber-800">{notice}</p> : null}
    <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2" style={{ containerType:'size' }}>
      <div ref={canvasRef} data-student-surface tabIndex={0} role="application" aria-label={'Editable canvas for '+slide.title}
        className="presentation-edit-canvas relative aspect-video touch-none rounded-lg shadow-sm ring-1 ring-slate-300 outline-none"
        style={{ width: 'max(0px, min(calc(100cqw - 1rem), calc((100cqh - 1rem) * 16 / 9)))', containerType:'inline-size', backgroundColor:slide.backgroundColor,
          ...(slide.backgroundImageUrl ? { backgroundImage:'url('+JSON.stringify(slide.backgroundImageUrl)+')', backgroundPosition:'center', backgroundRepeat:'no-repeat', backgroundSize:slide.imageFit } : {}) }}
        onPointerDown={event => { if (event.target === event.currentTarget) { setSelectedIds(new Set()); setMenu(null); finishText(); } }}
        onPointerMove={movePointer} onPointerUp={e=>endDrag(e)} onPointerCancel={e=>endDrag(e,true)} onLostPointerCapture={e=>endDrag(e,true)}>
        {shown.map(element => {
          const active = activeIds.has(element.id), editing = editingId === element.id;
          return <div key={element.id} data-slide-object role="button" tabIndex={0} aria-pressed={active}
            aria-label={element.kind === 'text' ? 'Text box: '+element.text : element.kind === 'image' ? 'Image: '+element.alt : element.shape+' shape'}
            className={'presentation-edit-object absolute '+(editing ? 'cursor-text' : 'cursor-move select-none')}
            style={{ left:element.xPercent+'%', top:element.yPercent+'%', width:element.widthPercent+'%', height:element.heightPercent+'%', zIndex:10+element.zIndex }}
            onFocus={event => { if (event.target === event.currentTarget && !dragRef.current && !activeIds.size) select(element.id); }}
            onClick={event => { event.stopPropagation(); if(clickAfterDrag.current){clickAfterDrag.current=false;return;} if(editing) return; select(element.id,event.shiftKey||event.ctrlKey||event.metaKey); }}
            onPointerDown={event => beginDrag(event,element,'move')}
            onKeyDown={event=>{if(event.key===' '){event.preventDefault(); event.stopPropagation(); select(element.id,event.shiftKey||event.ctrlKey||event.metaKey);} if((event.key==='Enter'||event.key==='F2')&&element.kind==='text'){event.preventDefault();event.stopPropagation();startText(element.id);}}}
            onDoubleClick={event => { if (element.kind === 'text') { event.stopPropagation(); dragRef.current=null; startText(element.id); } }}>
            <PresentationElementContent element={element}>
              {editing && element.kind === 'text' ? <InlineText text={element.text} onChange={text=>patch(new Set([element.id]),{text},false)} onFinish={finishText}/> : undefined}
            </PresentationElementContent>
            {active && selection.length===1 && !editing ? <span role="button" tabIndex={0} aria-label="Resize element" title="Drag to resize or use arrow keys"
              className="presentation-resize-handle absolute -right-2 -bottom-2 h-4 w-4 cursor-se-resize rounded-sm border-2 border-white shadow"
              onPointerDown={event=>beginDrag(event,element,'resize')}
              onKeyDown={event=>{if(!event.key.startsWith('Arrow')) return; event.stopPropagation();event.preventDefault();const step=event.shiftKey?5:1;patch(new Set([element.id]),{widthPercent:element.widthPercent+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),heightPercent:element.heightPercent+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0)});}}/> : null}
          </div>;
        })}
        {preview?.guideX != null ? <div aria-hidden className="presentation-snap-guide pointer-events-none absolute inset-y-0 z-[2000] w-px" style={{left:preview.guideX+'%'}} /> : null}
        {preview?.guideY != null ? <div aria-hidden className="presentation-snap-guide pointer-events-none absolute inset-x-0 z-[2000] h-px" style={{top:preview.guideY+'%'}} /> : null}
      </div>
    </div>
    {mediaOpen ? <Suspense fallback={<p role="status">Opening media library...</p>}><MediaModal ownerId={mediaOwner} presentationTheme={{selection:theme,vars:themeVars}}/></Suspense> : null}
  </div>;
}
