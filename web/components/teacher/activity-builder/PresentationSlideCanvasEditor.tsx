"use client";

import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, Copy, Pencil, Trash2, Type, Square, Circle } from "lucide-react";
import {
  clampPresentationElement, createPresentationShapeElement, createPresentationTextElement,
  presentationElementsForSlide,
} from "@/lib/learning-tracks/presentation-elements";
import type { LearningTrackPresentationElement, LearningTrackPresentationSlide } from "@/lib/learning-tracks/composition-types";

type DragSession = { pointerId: number; mode: "move" | "resize"; element: LearningTrackPresentationElement;
  startClientX: number; startClientY: number; moved: boolean };
const tag = "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600";

// The native textarea lives inside the object and retains its selection while
// controlled slide updates are saved. It never replaces the slide's geometry.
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
      input.style.height = `${Math.min(input.scrollHeight, input.parentElement?.clientHeight ?? input.scrollHeight)}px`;
    };
    fit();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (input.parentElement) observer?.observe(input.parentElement);
    return () => observer?.disconnect();
  }, [text]);
  return <textarea ref={ref} aria-label="Edit text on slide" maxLength={10000} value={text}
    className="block max-h-full w-full resize-none border-0 bg-transparent p-0 text-center font-semibold outline-none"
    style={{ font: 'inherit', color: 'inherit', lineHeight: 'inherit' }}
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
    className={`${tag} w-16`} value={draft.source === value ? draft.text : String(value)}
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
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const elements = useMemo(() => presentationElementsForSlide(slide), [slide]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const selected = elements.find(element => element.id === selectedId);
  const save = (next: LearningTrackPresentationElement[]) => onChange({ ...slide, elements: next });
  const patch = (id: string, value: Partial<LearningTrackPresentationElement>) => save(elements.map(element => element.id === id
    ? clampPresentationElement({ ...element, ...value } as LearningTrackPresentationElement) : element));
  const add = (kind: 'text' | 'rectangle' | 'ellipse') => {
    const options = { zIndex: Math.max(0, ...elements.map(element => element.zIndex)) + 1 };
    const element = kind === 'text' ? createPresentationTextElement(options) : createPresentationShapeElement(kind, options);
    save([...elements, element]); setSelectedId(element.id); setEditingId(null);
  };
  const remove = () => { save(elements.filter(element => element.id !== selectedId)); setSelectedId(null); setEditingId(null); };
  const beginDrag = (event: PointerEvent<HTMLElement>, element: LearningTrackPresentationElement, mode: DragSession['mode']) => {
    if (event.button !== 0 || editingId === element.id) return;
    event.stopPropagation(); event.currentTarget.focus(); setSelectedId(element.id); setEditingId(null);
    dragRef.current = { pointerId: event.pointerId, mode, element, startClientX: event.clientX, startClientY: event.clientY, moved: false };
  };
  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current, canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startClientX, event.clientY - drag.startClientY) < 3) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!drag.moved) { drag.moved = true; canvas.setPointerCapture(event.pointerId); setDragging(true); }
    event.preventDefault();
    const dx = (event.clientX - drag.startClientX) / rect.width * 100, dy = (event.clientY - drag.startClientY) / rect.height * 100;
    patch(drag.element.id, drag.mode === 'move'
      ? { xPercent: drag.element.xPercent + dx, yPercent: drag.element.yPercent + dy }
      : { widthPercent: drag.element.widthPercent + dx, heightPercent: drag.element.heightPercent + dy });
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null; setDragging(false);
    if (canvasRef.current?.hasPointerCapture(event.pointerId)) canvasRef.current.releasePointerCapture(event.pointerId);
  };
  const finishText = () => setEditingId(null);
  return <div className="flex h-full min-h-0 min-w-0 flex-col bg-slate-100 p-2">
    <div className="mb-1 flex shrink-0 flex-wrap items-center justify-between gap-1">
      <span className="truncate text-xs text-slate-600" title="Click to select. Double-click text to edit. Arrow keys move selected objects.">{slide.title}</span>
      <div role="toolbar" aria-label="Insert slide objects" className="flex gap-1">
        <button type="button" className={tag} onClick={() => add('text')}><Type size={14} />Text</button>
        <button type="button" className={tag} onClick={() => add('rectangle')}><Square size={14} />Rectangle</button>
        <button type="button" className={tag} onClick={() => add('ellipse')}><Circle size={14} />Circle</button>
      </div>
    </div>
    <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2" style={{ containerType: 'size' }}>
      <div ref={canvasRef} tabIndex={0} role="application" aria-label={`Editable canvas for ${slide.title}`}
        className="relative aspect-video max-w-5xl touch-none rounded-lg border-2 border-slate-300 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        style={{ width: 'max(0px, min(calc(100cqw - 1rem), calc((100cqh - 1rem) * 16 / 9)))', containerType: 'inline-size', backgroundColor: slide.backgroundColor,
          ...(slide.backgroundImageUrl ? { backgroundImage: `url(${JSON.stringify(slide.backgroundImageUrl)})`, backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundSize: slide.imageFit } : {}) }}
        onPointerDown={event => { if (event.target === event.currentTarget) { setSelectedId(null); setEditingId(null); } }}
        onPointerMove={movePointer} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
        onKeyDown={event => {
          if ((event.target as HTMLElement).closest('input, textarea, select, [role="toolbar"]')) return;
          if (!selected) return;
          if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove(); }
          if ((event.key === 'Enter' || event.key === 'F2') && selected.kind === 'text') { event.preventDefault(); setEditingId(selected.id); }
          if (event.key === 'Escape') { setSelectedId(null); setEditingId(null); }
          const delta = event.shiftKey ? 5 : 1;
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
            event.preventDefault(); patch(selected.id, { xPercent: selected.xPercent + (event.key === 'ArrowLeft' ? -delta : event.key === 'ArrowRight' ? delta : 0), yPercent: selected.yPercent + (event.key === 'ArrowUp' ? -delta : event.key === 'ArrowDown' ? delta : 0) });
          }
        }}>
        {elements.map(element => {
          const active = selectedId === element.id, editing = editingId === element.id;
          return <div key={element.id} data-slide-object role="button" tabIndex={0} aria-pressed={active}
            aria-label={element.kind === 'text' ? `Text box: ${element.text}` : `${element.shape} shape`}
            className={`absolute ${editing ? 'cursor-text' : 'cursor-move select-none'} ${active ? 'ring-2 ring-sky-500 ring-offset-2' : 'hover:ring-1 hover:ring-sky-300'} focus-visible:outline-2 focus-visible:outline-sky-600`}
            style={{ left: `${element.xPercent}%`, top: `${element.yPercent}%`, width: `${element.widthPercent}%`, height: `${element.heightPercent}%`, zIndex: 10 + element.zIndex }}
            onFocus={event => { if (event.target === event.currentTarget) setSelectedId(element.id); }}
            onClick={event => { event.stopPropagation(); setSelectedId(element.id); }}
            onPointerDown={event => beginDrag(event, element, 'move')}
            onDoubleClick={event => { if (element.kind === 'text') { event.stopPropagation(); dragRef.current = null; setSelectedId(element.id); setEditingId(element.id); } }}>
            {element.kind === 'text' ? <div className={`flex h-full w-full items-center justify-center overflow-hidden rounded-md px-2 text-center font-semibold whitespace-pre-wrap break-words ${element.showCard ? 'border-2 border-slate-600/40 bg-white/90 shadow-md' : ''}`}
              style={{ color: element.textColor, fontSize: `calc(${element.textSizePx} * 100cqw / 960)`, lineHeight: 1.2 }}>
              {editing ? <InlineText text={element.text} onChange={text => patch(element.id, { text })} onFinish={finishText} /> : element.text || 'Text'}
            </div> : <div className="h-full w-full shadow-sm" style={{ backgroundColor: element.fillColor, borderRadius: element.shape === 'ellipse' ? '9999px' : '.5rem' }} />}
            {active && !editing ? <span role="button" tabIndex={0} aria-label="Resize element" title="Drag to resize or use arrow keys"
              className="absolute -right-2 -bottom-2 h-4 w-4 cursor-se-resize rounded-sm border-2 border-white bg-sky-600 shadow"
              onPointerDown={event => beginDrag(event, element, 'resize')}
              onKeyDown={event => { if (!event.key.startsWith('Arrow')) return; event.stopPropagation(); event.preventDefault(); const step = event.shiftKey ? 5 : 1; patch(element.id, { widthPercent: element.widthPercent + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0), heightPercent: element.heightPercent + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0) }); }} /> : null}
          </div>;
        })}
        {selected && !dragging && !editingId ? <div role="toolbar" aria-label="Selected object" className="absolute z-[2000] flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-md"
          style={{ left: `clamp(.5rem, ${selected.xPercent}%, max(.5rem, calc(100% - 24rem)))`, top: `clamp(.5rem, calc(${selected.yPercent}% - 3rem), max(.5rem, calc(100% - 6rem)))` }}
          onPointerDown={event => event.stopPropagation()}>
          {selected.kind === 'text' ? <>
            <button type="button" className={tag} title="Edit text" aria-label="Edit text" onClick={() => setEditingId(selected.id)}><Pencil size={14} /></button>
            <SizeTag key={selected.id} value={selected.textSizePx} onChange={textSizePx => patch(selected.id, { textSizePx })} />
            <input aria-label="Text color" title="Text color" type="color" className="h-8 w-9 rounded border border-slate-300 bg-white p-1" value={selected.textColor} onChange={event => patch(selected.id, { textColor: event.target.value })} />
            <button type="button" className={tag} title="Readable card behind text" aria-label="Readable card behind text" aria-pressed={selected.showCard} onClick={() => patch(selected.id, { showCard: !selected.showCard })}><Copy size={14} /></button>
          </> : <>
            <select aria-label="Shape" className={`${tag} max-w-28`} value={selected.shape} onChange={event => patch(selected.id, { shape: event.target.value as 'rectangle' | 'ellipse' })}><option value="rectangle">Rectangle</option><option value="ellipse">Ellipse</option></select>
            <input aria-label="Fill color" title="Fill color" type="color" className="h-8 w-9 rounded border border-slate-300 bg-white p-1" value={selected.fillColor} onChange={event => patch(selected.id, { fillColor: event.target.value })} />
          </>}
          <button type="button" className={tag} title="Send back" aria-label="Send back" onClick={() => patch(selected.id, { zIndex: selected.zIndex - 1 })}><ArrowDown size={14} /></button>
          <button type="button" className={tag} title="Bring forward" aria-label="Bring forward" onClick={() => patch(selected.id, { zIndex: selected.zIndex + 1 })}><ArrowUp size={14} /></button>
          <button type="button" className={tag} title="Delete object" aria-label="Delete object" onClick={remove}><Trash2 size={14} /></button>
        </div> : null}
      </div>
    </div>
  </div>;
}
