'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { fromBase64, toBase64 } from './crdt';
import type { ResourceRecord, RoomResource } from './model';
import { createRoomCommands, ResourceRequestError } from './room-commands';

export async function resourceRequest<T>(body: Record<string, unknown>, keepalive = false): Promise<T> {
  const response = await fetch('/api/classroom-resources', { method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive });
  const result = await response.json();
  if (!response.ok) throw new ResourceRequestError(result.error || 'Could not open classroom activity', response.status);
  return result;
}
export function useRoomResource(roomId: string, enabled: boolean) {
  const [room, setRoom] = useState<RoomResource>({ resource_id: null, slide_index: 0, revision: 0 });
  const current = useRef(room);
  const [error, setError] = useState('');
  const apply = useCallback((value: RoomResource) => {
    if (value.revision < current.current.revision) return;
    current.current = value; setRoom(value);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const result = await resourceRequest<{ room: RoomResource }>({ action: 'room', roomId });
        if (!disposed) { apply(result.room); setError(''); }
      } catch (cause) { if (!disposed) setError((cause as Error).message); }
      if (!disposed) timer = setTimeout(refresh, 1500);
    };
    void refresh();
    return () => { disposed = true; clearTimeout(timer); };
  }, [roomId, enabled, apply]);
  const command = useRef<ReturnType<typeof createRoomCommands> | null>(null);
  useEffect(() => {
    command.current = createRoomCommands(() => current.current, apply,
      body => resourceRequest({ ...body, roomId }),
      () => resourceRequest({ action: 'room', roomId }));
    return () => { command.current = null; };
  }, [apply, roomId]);
  const select = useCallback((id: string | null) => command.current
    ? command.current({ action: 'select', id }) : Promise.reject(new Error('Opening classroom. Try again shortly.')), []);
  const slide = useCallback((id: string, index: number, slideId?: string) => command.current
    ? command.current({ action: 'slide', id, index, slideId }) : Promise.reject(new Error('Opening classroom. Try again shortly.')), []);
  return { room, select, slide, error };
}

// The transport knows nothing about editor chrome or Daily. Remote snapshots merge
// into the same Y.Doc; applying a server snapshot never clears local unacknowledged edits.
// Memory-only retry buffer survives local Meeting/Learn transitions. No document
// text is placed in persistent browser storage or diagnostics.
const pendingWrites = new Map<string, string>();
export function useResourceDocument(id: string, roomId?: string, onPending?: (pending: boolean) => void) {
  const [loaded, setLoaded] = useState<{ doc: Y.Doc; resource: ResourceRecord; editable: boolean } | null>(null);
  const [status, setStatus] = useState('Opening…');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const pendingCallback = useRef(onPending);
  useEffect(() => { pendingCallback.current = onPending; }, [onPending]);
  useEffect(() => {
    const doc = new Y.Doc();
    let disposed = false;
    let local = 0, acknowledged = 0, ready = false;
    let timer: ReturnType<typeof setTimeout>;
    const scope = { id, ...(roomId ? { roomId } : {}) };
    const key = `${roomId ?? 'library'}:${id}`;
    const queued = pendingWrites.get(key);
    if (queued) { Y.applyUpdate(doc, fromBase64(queued), 'server'); local++; pendingCallback.current?.(true); }
    const changed = (_update: Uint8Array, origin: unknown) => {
      if (origin === 'server') return;
      local++; pendingWrites.set(key, toBase64(Y.encodeStateAsUpdate(doc))); setStatus('Saving…'); pendingCallback.current?.(true);
    };
    doc.on('update', changed);
    const cycle = async () => {
      const saving = ready && local > acknowledged;
      const version = local;
      try {
        const result = await resourceRequest<{ resource: ResourceRecord; editable?: boolean }>({
          action: saving ? 'update' : 'read', ...scope,
          ...(saving ? { update: toBase64(Y.encodeStateAsUpdate(doc)) } : {}),
        });
        if (disposed) return;
        Y.applyUpdate(doc, fromBase64(result.resource.state), 'server');
        setRevision(result.resource.revision);
        if (!ready) { ready = true; setLoaded({ doc, resource: result.resource, editable: result.editable === true }); }
        if (saving) acknowledged = version;
        const pending = local > acknowledged;
        if (!pending) pendingWrites.delete(key);
        pendingCallback.current?.(pending);
        setStatus(pending ? 'Saving…' : 'Saved'); setError('');
      } catch (cause) {
        if (disposed) return;
        setError((cause as Error).message); setStatus(local > acknowledged ? 'Not saved — retrying' : 'Connection interrupted — retrying');
      }
      if (!disposed) timer = setTimeout(cycle, local > acknowledged ? 500 : 1500);
    };
    const unload = (event: BeforeUnloadEvent) => {
      if (local > acknowledged) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', unload);
    void cycle();
    return () => {
      disposed = true; clearTimeout(timer); doc.off('update', changed);
      if (local > acknowledged) {
        const update = toBase64(Y.encodeStateAsUpdate(doc));
        pendingWrites.set(key, update);
        void resourceRequest({ action: 'update', ...scope, update }, update.length < 60000).then(() => {
          if (pendingWrites.get(key) === update) pendingWrites.delete(key);
        }).catch(() => { /* Retained in memory; reopening retries without replacing saved work. */ });
      }
      doc.destroy();
      window.removeEventListener('beforeunload', unload);
    };
  }, [id, roomId]);
  return { loaded, status, error, revision };
}
