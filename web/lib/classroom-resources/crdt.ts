import * as Y from 'yjs';
import { yXmlFragmentToProsemirrorJSON } from '@tiptap/y-tiptap';
import { blankSlide, slidesSchema, type ResourceKind } from './model';
import { orderedSlides } from './deck';

export function createResourceDocument(kind: ResourceKind): Y.Doc {
  const doc = new Y.Doc();
  if (kind === 'presentation') {
    const slide = blankSlide(); doc.getMap('slides').set(slide.id, slide);
  } else {
    // Seed a shared text identity as well as the paragraph. Otherwise simultaneous
    // first writers create competing text nodes, and reconciliation can erase
    // local undo ownership even though the visible text merges correctly.
    const paragraph = new Y.XmlElement('paragraph');
    paragraph.insert(0, [new Y.XmlText()]);
    doc.getXmlFragment('document').insert(0, [paragraph]);
  }
  return doc;
}

// Shared with the browser and server. Never replace a document with a text snapshot:
// Yjs merges concurrent insertions and makes retries idempotent.
export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(binary);
}
export function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}
export function validateResource(doc: Y.Doc, kind: ResourceKind) {
  const key = kind === 'document' ? 'document' : 'slides';
  if ([...doc.share.keys()].some(name => name !== key && !(kind === 'presentation' && name === 'slideOrder'))) throw new Error('Invalid shared content');
  if (kind === 'presentation') {
    const map = doc.getMap('slides');
    const order = doc.getMap('slideOrder');
    if ([...order.keys()].some(value => value !== 'ids')) throw new Error('Invalid slide order');
    const ids = order.get('ids');
    if (ids !== undefined && (!Array.isArray(ids) || ids.length > 100 || ids.some(id => typeof id !== 'string' || !id || id.length > 80) || new Set(ids).size !== ids.length)) throw new Error('Invalid slide order');
    const slides = [...map.values()];
    slidesSchema.parse(slides);
    if ([...map.entries()].some(([id, slide]) => (slide as { id: string }).id !== id)) throw new Error('Invalid slide identity');
    if (new Set(slides.map(slide => (slide as { id: string }).id)).size !== slides.length) throw new Error('Duplicate slide');
    return;
  }
  const json = yXmlFragmentToProsemirrorJSON(doc.getXmlFragment('document'));
  let nodes = 0;
  const visit = (node: unknown, depth = 0) => {
    if (++nodes > 20000 || depth > 25 || !node || typeof node !== 'object') throw new Error('Document too complex');
    const item = node as { type?: string; text?: unknown; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: unknown }[]; content?: unknown[] };
    if (!['doc', 'paragraph', 'text', 'heading', 'bulletList', 'orderedList', 'listItem', 'hardBreak'].includes(item.type ?? '')) throw new Error('Unsupported document content');
    if (item.text !== undefined && (typeof item.text !== 'string' || item.text.length > 100000)) throw new Error('Invalid text');
    if (item.attrs && Object.entries(item.attrs).some(([key, value]) => !((key === 'level' && [1,2,3].includes(Number(value))) || (key === 'start' && Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 10000)))) throw new Error('Unsupported attributes');
    if (item.marks?.some(mark => !['bold', 'italic', 'underline'].includes(mark.type) || mark.attrs && Object.keys(mark.attrs).length)) throw new Error('Unsupported formatting');
    if (item.content !== undefined && !Array.isArray(item.content)) throw new Error('Invalid document');
    item.content?.forEach(child => visit(child, depth + 1));
  };
  visit(json);
}
export function savedDeckSlides(state: string) {
  const doc = new Y.Doc();
  try { Y.applyUpdate(doc, fromBase64(state)); return orderedSlides(doc); }
  finally { doc.destroy(); }
}
export function mergeResource(base: string, update: string, kind: ResourceKind): string {
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, fromBase64(base));
    Y.applyUpdate(doc, fromBase64(update));
    validateResource(doc, kind);
    const result = toBase64(Y.encodeStateAsUpdate(doc));
    if (result.length > 1_400_000) throw new Error('Activity storage limit reached');
    return result;
  } finally { doc.destroy(); }
}
