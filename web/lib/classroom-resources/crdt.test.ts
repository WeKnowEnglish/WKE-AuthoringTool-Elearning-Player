import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { fromBase64, mergeResource, toBase64 } from './crdt';
import { blankSlide, roomId } from './model';

const encode = (doc: Y.Doc) => toBase64(Y.encodeStateAsUpdate(doc));
const restore = (state: string) => { const doc = new Y.Doc(); Y.applyUpdate(doc, fromBase64(state)); return doc; };
function initial() {
  const doc = new Y.Doc(); const paragraph = new Y.XmlElement('paragraph');
  const text = new Y.XmlText(); text.insert(0, 'Class'); paragraph.insert(0, [text]);
  doc.getXmlFragment('document').insert(0, [paragraph]); return doc;
}
describe('first-party classroom writing merge', () => {
  it('keeps concurrent teacher and student edits, independent of arrival order, including retries', () => {
    const base = initial(), a = restore(encode(base)), b = restore(encode(base));
    const text = (doc: Y.Doc) => (doc.getXmlFragment('document').get(0) as Y.XmlElement).get(0) as Y.XmlText;
    text(a).insert(0, 'Our '); text(b).insert(5, ' writes together.');
    const first = mergeResource(mergeResource(encode(base), encode(a), 'document'), encode(b), 'document');
    const reverse = mergeResource(mergeResource(encode(base), encode(b), 'document'), encode(a), 'document');
    expect(text(restore(first)).toString()).toBe('Our Class writes together.');
    expect(text(restore(reverse)).toString()).toBe('Our Class writes together.');
    expect(mergeResource(first, encode(a), 'document')).toBe(first);
    [base,a,b].forEach(doc => doc.destroy());
  });
  it('restores a saved deck for late joiners and preserves another slide during an edit', () => {
    const doc = new Y.Doc(), one = blankSlide(), two = blankSlide();
    const map = doc.getMap('slides'); map.set(one.id, one); map.set(two.id, two);
    const state = encode(doc), editor = restore(state);
    editor.getMap('slides').set(one.id, { ...one, title: 'Updated' });
    const saved = restore(mergeResource(state, encode(editor), 'presentation'));
    expect(saved.getMap('slides').get(one.id)).toMatchObject({ title: 'Updated' });
    expect(saved.getMap('slides').get(two.id)).toEqual(two);
    [doc,editor,saved].forEach(value => value.destroy());
  });
  it('rejects unsupported embeds, unexpected shared state, malformed changes and empty decks', () => {
    const base = initial(), attack = restore(encode(base));
    attack.getXmlFragment('document').insert(1, [new Y.XmlElement('iframe')]);
    expect(() => mergeResource(encode(base), encode(attack), 'document')).toThrow('Unsupported');
    const extra = restore(encode(base)); extra.getMap('permissions').set('host', true);
    expect(() => mergeResource(encode(base), encode(extra), 'document')).toThrow('Invalid shared');
    expect(() => mergeResource(encode(base), '/w==', 'document')).toThrow();
    const empty = new Y.Doc(); expect(() => mergeResource(encode(empty), encode(empty), 'presentation')).toThrow();
    [base,attack,extra,empty].forEach(doc => doc.destroy());
  });
  it('recognizes both classroom room contracts without accepting URLs or invitation queries', () => {
    expect(roomId.safeParse('vcs_test-room').success).toBe(true);
    expect(roomId.safeParse('10000000-0000-4000-8000-000000000001').success).toBe(true);
    for (const value of ['/beta-live/123', 'vcs_a?invite=secret', 'other_room']) expect(roomId.safeParse(value).success).toBe(false);
  });
});
