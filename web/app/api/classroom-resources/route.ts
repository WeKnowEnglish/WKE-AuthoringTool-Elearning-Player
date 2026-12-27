import { NextResponse } from 'next/server';
import { z } from 'zod';
import * as Y from 'yjs';
import { createServiceRoleSupabase } from '@/lib/supabase/service-role-client';
import { resourceAccess, ResourceError } from '@/lib/classroom-resources/access';
import { encodedState, resourceKind, roomId, type ResourceRecord, type RoomResource } from '@/lib/classroom-resources/model';
import { createResourceDocument, mergeResource, toBase64 } from '@/lib/classroom-resources/crdt';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), roomId: roomId.optional() }),
  z.object({ action: z.literal('room'), roomId }),
  z.object({ action: z.literal('create'), roomId: roomId.optional(), kind: resourceKind, title: z.string().trim().min(1).max(160) }),
  z.object({ action: z.literal('read'), roomId: roomId.optional(), id: z.uuid() }),
  z.object({ action: z.literal('update'), roomId: roomId.optional(), id: z.uuid(), update: encodedState }),
  z.object({ action: z.literal('select'), roomId, id: z.uuid().nullable(), revision: z.number().int().nonnegative() }),
  z.object({ action: z.literal('slide'), roomId, id: z.uuid(), index: z.number().int().min(0).max(99), revision: z.number().int().nonnegative() }),
]);
const fields = 'id,title,kind,state,revision';
export async function POST(request: Request) {
  const respond = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
  const origin = new URL(process.env.APP_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_ORIGIN?.trim() || request.url).origin;
  if (request.headers.get('origin') && request.headers.get('origin') !== origin) return respond({ error: 'Invalid origin' }, 403);
  if (Number(request.headers.get('content-length')) > 1_500_000) return respond({ error: 'Activity too large' }, 413);
  const raw = await request.text();
  if (raw.length > 1_500_000) return respond({ error: 'Activity too large' }, 413);
  const parsed = requestSchema.safeParse((() => { try { return JSON.parse(raw); } catch { return null; } })());
  if (!parsed.success) return respond({ error: 'Invalid activity request' }, 400);
  const body = parsed.data;
  try {
    const access = await resourceAccess(body.roomId);
    const db = createServiceRoleSupabase();
    if (!db) throw new ResourceError('Activities unavailable. Retry shortly.', 503);
    let room: RoomResource = { resource_id: null, slide_index: 0, revision: 0 };
    if (body.roomId) {
      const result = await db.from('classroom_resource_rooms').select('resource_id,slide_index,revision').eq('room_id', body.roomId).eq('teacher_id', access.teacherId).maybeSingle();
      if (result.error) throw result.error;
      if (result.data) room = result.data;
    }
    if (body.action === 'room') return respond({ room });
    if (['list', 'create', 'select', 'slide'].includes(body.action) && !access.host) throw new ResourceError('Teacher controls only');
    if (body.action === 'list') {
      const result = await db.from('classroom_resources').select('id,title,kind').eq('teacher_id', access.teacherId).order('updated_at', { ascending: false }).limit(200);
      if (result.error) throw result.error;
      return respond({ resources: result.data });
    }
    if (body.action === 'create') {
      const doc = createResourceDocument(body.kind);
      const state = toBase64(Y.encodeStateAsUpdate(doc));
      doc.destroy();
      const result = await db.from('classroom_resources').insert({ teacher_id: access.teacherId, title: body.title, kind: body.kind, state }).select(fields).single();
      if (result.error) throw result.error;
      return respond({ resource: result.data });
    }
    const id = body.id;
    if (id && !access.host && room.resource_id !== id) {
      const used = await db.from('classroom_resource_uses').select('resource_id').eq('room_id', body.roomId!).eq('resource_id', id).maybeSingle();
      if (used.error || !used.data) throw new ResourceError('This activity is not open in your classroom');
    }
    const read = async () => {
      const result = await db.from('classroom_resources').select(fields).eq('id', id!).eq('teacher_id', access.teacherId).maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw new ResourceError('Activity unavailable', 404);
      return result.data as ResourceRecord;
    };
    if (body.action === 'select' || body.action === 'slide') {
      if (id) await read(); // Owner check before binding content to any room.
      if (body.revision !== room.revision || body.action === 'slide' && room.resource_id !== id) throw new ResourceError('Classroom changed. Retry your selection.', 409);
      const next = { resource_id: id, slide_index: body.action === 'slide' ? body.index : 0, revision: room.revision + 1 };
      const write = room.revision === 0
        ? await db.from('classroom_resource_rooms').insert({ ...next, room_id: body.roomId, teacher_id: access.teacherId }).select('revision')
        : await db.from('classroom_resource_rooms').update(next).eq('room_id', body.roomId).eq('teacher_id', access.teacherId).eq('revision', room.revision).select('revision');
      if (write.error?.code === '23505' || !write.error && !write.data?.length) throw new ResourceError('Classroom changed. Retry your selection.', 409);
      if (write.error) throw write.error;
      if (id) {
        const used = await db.from('classroom_resource_uses').upsert({ room_id: body.roomId, resource_id: id }, { ignoreDuplicates: true });
        if (used.error) throw used.error;
      }
      return respond({ room: next });
    }
    if (body.action === 'read') { const resource = await read(); return respond({ resource, editable: access.host || resource.kind === 'document' }); }
    if (body.action === 'update') {
      for (let attempt = 0; attempt < 8; attempt++) {
        const current = await read();
        if (!access.host && current.kind !== 'document') throw new ResourceError('Only the teacher edits slides');
        let state: string;
        try { state = mergeResource(current.state, body.update, current.kind); }
        catch { throw new ResourceError('Content or size is not supported. Your local work is still open.', 422); }
        if (state === current.state) return respond({ resource: current });
        const saved = await db.from('classroom_resources').update({ state, revision: current.revision + 1, updated_at: new Date().toISOString() })
          .eq('id', current.id).eq('teacher_id', access.teacherId).eq('revision', current.revision).select(fields);
        if (saved.error) throw saved.error;
        if (saved.data?.length) return respond({ resource: saved.data[0] });
      }
      throw new ResourceError('Many edits arrived together. Retrying save.', 409);
    }
    return respond({ error: 'Unsupported request' }, 400);
  } catch (error) {
    return respond({ error: error instanceof ResourceError ? error.message : 'Activities unavailable. Your work has not been discarded; please retry.' }, error instanceof ResourceError ? error.status : 503);
  }
}
