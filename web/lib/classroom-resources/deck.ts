import type * as Y from 'yjs';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';
import { blankSlide } from './model';

/**
 * Legacy decks used the timestamp-prefixed ID as their order. Keep that order
 * until a teacher first changes the sequence. The separate CRDT map avoids
 * rewriting slide content during reorder; concurrent additions absent from
 * the winning order remain visible in deterministic order.
 */
export function orderedSlides(doc: Y.Doc): LearningTrackPresentationSlide[] {
  const map = doc.getMap<LearningTrackPresentationSlide>('slides');
  const order = doc.getMap<unknown>('slideOrder').get('ids');
  const ids = new Set<string>();
  if (Array.isArray(order)) {
    for (const id of order) if (typeof id === 'string' && map.has(id)) ids.add(id);
  }
  for (const id of [...map.keys()].sort((a,b) => a.localeCompare(b))) ids.add(id);
  return [...ids].map(id => map.get(id)!);
}

export function reorderSlide(doc: Y.Doc, id: string, targetIndex: number): boolean {
  const ids = orderedSlides(doc).map(slide => slide.id);
  const current = ids.indexOf(id);
  if (current < 0 || targetIndex < 0 || targetIndex >= ids.length || current === targetIndex) return false;
  ids.splice(current, 1);
  ids.splice(targetIndex, 0, id);
  doc.getMap('slideOrder').set('ids', ids);
  return true;
}

export function appendSlide(doc: Y.Doc, afterId?: string, source?: LearningTrackPresentationSlide): LearningTrackPresentationSlide | null {
  const slides = orderedSlides(doc);
  if (slides.length >= 100) return null;
  const blank = blankSlide();
  const copy = source ? { ...structuredClone(source), id: blank.id,
    title: ('Copy of ' + source.title).slice(0, 160),
    ...(source.elements ? { elements: source.elements.map(element => ({ ...structuredClone(element), id: crypto.randomUUID() })) } : {}),
  } : { ...blank, title: 'Slide ' + (slides.length + 1) };
  const ids = slides.map(slide => slide.id);
  const after = afterId ? ids.indexOf(afterId) : -1;
  ids.splice(after < 0 ? ids.length : after + 1, 0, copy.id);
  doc.transact(() => {
    doc.getMap('slides').set(copy.id, copy);
    doc.getMap('slideOrder').set('ids', ids);
  });
  return copy;
}

/** Deleting the last remaining slide is not allowed. Select the next slide,
 * otherwise the previous one; the selected ID does not depend on current order. */
export function removeSlide(doc: Y.Doc, id: string): string | null {
  const slides = orderedSlides(doc);
  const index = slides.findIndex(slide => slide.id === id);
  if (index < 0 || slides.length <= 1) return null;
  const next = slides[index + 1] ?? slides[index - 1];
  doc.transact(() => {
    doc.getMap('slides').delete(id);
    doc.getMap('slideOrder').set('ids', slides.filter(slide => slide.id !== id).map(slide => slide.id));
  });
  return next.id;
}

export function slideIndexFor(slides: LearningTrackPresentationSlide[], slideId: string | null | undefined, fallback: number): number {
  const exact = slideId ? slides.findIndex(slide => slide.id === slideId) : -1;
  return exact >= 0 ? exact : Math.max(0, Math.min(fallback, slides.length - 1));
}
