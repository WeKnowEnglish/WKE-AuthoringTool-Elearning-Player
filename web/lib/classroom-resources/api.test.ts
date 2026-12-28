import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as Y from 'yjs';
import { fromBase64, toBase64 } from './crdt';
import { blankSlide } from './model';
import { appendSlide, orderedSlides, reorderSlide, slideIndexFor } from './deck';
const fixtures = vi.hoisted(() => ({ access: vi.fn(), service: vi.fn() }));
vi.mock('./access', async importOriginal => {
  const actual = await importOriginal<typeof import('./access')>();
  return { ...actual, resourceAccess: fixtures.access };
});
vi.mock('@/lib/supabase/service-role-client', () => ({ createServiceRoleSupabase: fixtures.service }));
import { POST } from '@/app/api/classroom-resources/route';
import { ResourceError } from './access';

const teacher = '10000000-0000-4000-8000-000000000001';
const room = '20000000-0000-4000-8000-000000000001';
const documentId = '30000000-0000-4000-8000-000000000001';
const deckId = '30000000-0000-4000-8000-000000000002';
type Row = Record<string, unknown>;
let tables: Record<string, Row[]>;
let collide: (() => void) | null;
// Minimal fluent database fixture, scoped to the actual route's filtering/CAS contract.
function table(name: string) {
  const filters: [string, unknown][] = [];
  let operation = 'read', value: Row | null = null;
  const execute = () => {
    if (operation === 'update' && collide) { const run = collide; collide = null; run(); }
    let rows = tables[name].filter(row => filters.every(([key, expected]) => row[key] === expected));
    if (operation === 'update') rows.forEach(row => Object.assign(row, value));
    if (operation === 'insert' || operation === 'upsert') {
      if (operation === 'upsert' && tables[name].some(row => row.room_id === value?.room_id && row.resource_id === value?.resource_id)) return { data: [], error: null };
      const row = { id: crypto.randomUUID(), revision: 0, ...value }; tables[name].push(row); rows = [row];
    }
    return { data: rows.map(row => ({ ...row })), error: null };
  };
  const query = {
    select: () => query, order: () => query, limit: () => query,
    eq: (key: string, expected: unknown) => { filters.push([key, expected]); return query; },
    insert: (row: Row) => { operation = 'insert'; value = row; return query; },
    upsert: (row: Row) => { operation = 'upsert'; value = row; return query; },
    update: (row: Row) => { operation = 'update'; value = row; return query; },
    maybeSingle: async () => { const result = execute(); return { ...result, data: result.data[0] ?? null }; },
    single: async () => { const result = execute(); return { ...result, data: result.data[0] ?? null }; },
    then: (resolve: (result: ReturnType<typeof execute>) => unknown) => Promise.resolve(execute()).then(resolve),
  };
  return query;
}
const encode = (doc: Y.Doc) => toBase64(Y.encodeStateAsUpdate(doc));
const request = async (body: object, origin = 'http://localhost') => {
  const response = await POST(new Request('http://localhost/api/classroom-resources', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(body) }));
  return { status: response.status, body: await response.json() };
};
beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', ''); vi.stubEnv('NEXT_PUBLIC_APP_ORIGIN', '');
  const doc = new Y.Doc(); const p = new Y.XmlElement('paragraph'); const text = new Y.XmlText(); text.insert(0, 'Class'); p.insert(0, [text]); doc.getXmlFragment('document').insert(0, [p]);
  const deck = new Y.Doc(), slide = blankSlide(); deck.getMap('slides').set(slide.id, slide);
  tables = {
    classroom_resources: [
      { id: documentId, title: 'Writing', kind: 'document', teacher_id: teacher, revision: 0, state: encode(doc) },
      { id: deckId, title: 'Slides', kind: 'presentation', teacher_id: teacher, revision: 0, state: encode(deck) },
    ],
    classroom_resource_rooms: [{ room_id: room, teacher_id: teacher, resource_id: documentId, slide_index: 0, revision: 1 }],
    classroom_resource_uses: [],
  };
  doc.destroy(); deck.destroy(); collide = null;
  fixtures.access.mockResolvedValue({ teacherId: teacher, host: true });
  fixtures.service.mockReturnValue({ from: table });
});
describe('native activity API authorization and durability', () => {
  it('prepares content independently of a room, then shares only the owner’s selected activity', async () => {
    expect((await request({ action: 'create', kind: 'presentation', title: 'Tomorrow' })).status).toBe(200);
    const select = await request({ action: 'select', roomId: room, id: deckId, revision: 1 });
    expect(select.body.room).toMatchObject({ resource_id: deckId, slide_index: 0, revision: 2 });
    expect((await request({ action: 'select', roomId: room, id: documentId, revision: 1 })).status).toBe(409);
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: false });
    const read = await request({ action: 'read', roomId: room, id: deckId });
    expect(read.body.editable).toBe(false);
    expect((await request({ action: 'update', roomId: room, id: deckId, update: read.body.resource.state })).status).toBe(403);
    expect((await request({ action: 'select', roomId: room, id: documentId, revision: 2 })).status).toBe(403);
    expect((await request({ action: 'list', roomId: room })).status).toBe(403);
    expect((await request({ action: 'create', roomId: room, kind: 'document', title: 'Blocked' })).status).toBe(403);
  });
  it('pins the actual slide ID for late-join/reconnect after reorder and resolves legacy numeric navigation', async () => {
    const doc = new Y.Doc();
    Y.applyUpdate(doc, fromBase64(String(tables.classroom_resources[1].state)));
    const first = orderedSlides(doc)[0], second = appendSlide(doc, first.id)!;
    const save = await request({ action: 'update', id: deckId, update: encode(doc) });
    expect(save.status).toBe(200);
    const selected = await request({ action: 'select', roomId: room, id: deckId, revision: 1 });
    expect(selected.body.room).toMatchObject({ resource_id: deckId, slide_index: 0, slide_id: first.id });
    const navigation = await request({ action: 'slide', roomId: room, id: deckId, index: 1, slideId: second.id, revision: 2 });
    expect(navigation.body.room).toMatchObject({ slide_id: second.id, slide_index: 1, slide_content_revision: save.body.resource.revision });
    reorderSlide(doc, second.id, 0);
    expect((await request({ action: 'update', id: deckId, update: encode(doc) })).status).toBe(200);
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: false });
    const late = await request({ action: 'room', roomId: room });
    const read = await request({ action: 'read', roomId: room, id: deckId });
    const learner = new Y.Doc(); Y.applyUpdate(learner, fromBase64(read.body.resource.state));
    const slides = orderedSlides(learner);
    expect(slides[slideIndexFor(slides, late.body.room.slide_id, late.body.room.slide_index)].id).toBe(second.id);
    expect(late.body.room.slide_index).toBe(1); // position deliberately remains historical until next command
    expect((await request({ action: 'slide', roomId: room, id: deckId, index: 0, revision: 3 })).status).toBe(403);
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: true });
    expect((await request({ action: 'slide', roomId: room, id: deckId, index: 0, slideId: 'not-saved', revision: 3 })).status).toBe(409);
    const legacy = await request({ action: 'slide', roomId: room, id: deckId, index: 0, revision: 3 });
    expect(legacy.body.room).toMatchObject({ slide_id: second.id, slide_index: 0 });
    [doc,learner].forEach(d => d.destroy());
  });
  it('accepts student document edits and retries CAS collisions without losing another writer’s work', async () => {
    const base = String(tables.classroom_resources[0].state);
    const a = new Y.Doc(), b = new Y.Doc(); Y.applyUpdate(a, fromBase64(base)); Y.applyUpdate(b, fromBase64(base));
    const text = (doc: Y.Doc) => (doc.getXmlFragment('document').get(0) as Y.XmlElement).get(0) as Y.XmlText;
    text(a).insert(0, 'Our '); text(b).insert(5, ' together');
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: false });
    collide = () => { Object.assign(tables.classroom_resources[0], { state: encode(b), revision: 1 }); };
    const result = await request({ action: 'update', roomId: room, id: documentId, update: encode(a) });
    expect(result.status).toBe(200); expect(result.body.resource.revision).toBe(2);
    const saved = new Y.Doc(); Y.applyUpdate(saved, fromBase64(result.body.resource.state));
    expect(text(saved).toString()).toBe('Our Class together');
    [a,b,saved].forEach(doc => doc.destroy());
  });
  it('does not disclose another teacher’s content, an unpresented document, or ended-room content', async () => {
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: false });
    expect((await request({ action: 'read', roomId: room, id: deckId })).status).toBe(403);
    fixtures.access.mockResolvedValue({ teacherId: 'another-teacher', host: true });
    expect((await request({ action: 'read', id: documentId })).status).toBe(404);
    fixtures.access.mockRejectedValue(new ResourceError('Classroom admission required'));
    expect((await request({ action: 'read', roomId: room, id: documentId })).status).toBe(403);
  });
  it('keeps admission checks on in-flight writes after a switch, and rejects cross-origin submissions', async () => {
    tables.classroom_resource_uses.push({ room_id: room, resource_id: documentId });
    tables.classroom_resource_rooms[0].resource_id = deckId;
    fixtures.access.mockResolvedValue({ teacherId: teacher, host: false });
    const result = await request({ action: 'update', roomId: room, id: documentId, update: tables.classroom_resources[0].state });
    expect(result.status).toBe(200);
    expect((await request({ action: 'read', roomId: room, id: documentId }, 'https://unrelated.example')).status).toBe(403);
  });
});
