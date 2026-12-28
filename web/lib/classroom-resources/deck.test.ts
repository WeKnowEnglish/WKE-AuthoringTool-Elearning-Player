import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { appendSlide, orderedSlides, removeSlide, reorderSlide, slideIndexFor } from './deck';
import { mergeResource, toBase64, fromBase64 } from './crdt';
import { blankSlide } from './model';
import { createPresentationTextElement } from '@/lib/learning-tracks/presentation-elements';

const sample = () => {
  const doc = new Y.Doc();
  for (const title of ['C', 'A', 'B']) {
    const slide = { ...blankSlide(), id: title.toLowerCase(), title };
    doc.getMap('slides').set(slide.id, slide);
  }
  return doc;
};
const encode = (doc: Y.Doc) => toBase64(Y.encodeStateAsUpdate(doc));
const restore = (value: string) => { const doc = new Y.Doc(); Y.applyUpdate(doc, fromBase64(value)); return doc; };
describe('stable presentation deck order', () => {
  it('preserves the historical ID order until the teacher reorders, then restores that order on reconnect', () => {
    const doc = sample();
    expect(orderedSlides(doc).map(s => s.id)).toEqual(['a', 'b', 'c']);
    expect(reorderSlide(doc, 'a', 2)).toBe(true);
    const reopened = restore(encode(doc));
    const slides = orderedSlides(reopened);
    expect(slides.map(s => s.id)).toEqual(['b', 'c', 'a']);
    expect(slideIndexFor(slides, 'a', 0)).toBe(2);
    expect(slideIndexFor(slides, null, 1)).toBe(1);
    doc.destroy(); reopened.destroy();
  });
  it('duplicates with fresh identities, inserts immediately after selection and does not mutate the original', () => {
    const doc = sample(); const source = { ...orderedSlides(doc)[1], elements: [createPresentationTextElement({ id: 'original', text: 'Vocabulary' })] };
    doc.getMap('slides').set(source.id, source);
    const copy = appendSlide(doc, source.id, source)!;
    expect(orderedSlides(doc).map(s => s.id)).toEqual(['a', 'b', copy.id, 'c']);
    expect(copy.title).toBe('Copy of B'); expect(copy.elements?.[0].id).not.toBe('original');
    expect(copy.elements?.[0]).toMatchObject({ text: 'Vocabulary' });
    expect(doc.getMap('slides').get('b')).toEqual(source);
    doc.destroy();
  });
  it('removes adjacent forward then backward and never deletes the last slide', () => {
    const doc = sample();
    expect(removeSlide(doc, 'b')).toBe('c');
    expect(removeSlide(doc, 'c')).toBe('a');
    expect(removeSlide(doc, 'a')).toBeNull();
    expect(orderedSlides(doc).map(s => s.id)).toEqual(['a']);
    doc.destroy();
  });
  it('keeps concurrent slide edits and additions while independently changing order', () => {
    const doc = sample(), base = encode(doc);
    const a = restore(base), b = restore(base);
    reorderSlide(a, 'c', 0);
    const c = orderedSlides(b).find(slide => slide.id === 'c')!;
    b.getMap('slides').set('c', { ...c, title: 'New C' });
    const added = appendSlide(b, 'b')!;
    const merged = restore(mergeResource(mergeResource(base, encode(a), 'presentation'), encode(b), 'presentation'));
    expect(orderedSlides(merged).map(slide => slide.id).sort()).toEqual(['a','b','c',added.id].sort());
    expect(merged.getMap('slides').get('c')).toMatchObject({ title: 'New C' });
    [doc,a,b,merged].forEach(d => d.destroy());
  });
  it('rejects malformed order, extra metadata, and mismatched map IDs', () => {
    const base = sample(), raw = encode(base);
    for (const ids of [['a', 'a'], [0], 'abc']) {
      const copy = restore(raw); copy.getMap('slideOrder').set('ids', ids);
      expect(() => mergeResource(raw, encode(copy), 'presentation')).toThrow('Invalid slide order');
      copy.destroy();
    }
    const mismatch = restore(raw);
    mismatch.getMap('slides').set('wrong-key', { ...blankSlide(), id: 'right-id' });
    expect(() => mergeResource(raw, encode(mismatch), 'presentation')).toThrow('Invalid slide identity');
    [base,mismatch].forEach(d => d.destroy());
  });
});
