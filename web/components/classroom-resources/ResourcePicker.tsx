'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FileText, Presentation } from 'lucide-react';
import { resourceRequest } from '@/lib/classroom-resources/client';
import type { ResourceRecord, ResourceKind, ResourceSummary } from '@/lib/classroom-resources/model';

export function ResourcePicker({ roomId, onSelect, disabled = false, initialKind = null }: { roomId?: string; onSelect: (id: string) => Promise<void>; disabled?: boolean; initialKind?: ResourceKind | null }) {
  const [items, setItems] = useState<ResourceSummary[]>([]);
  const [kind, setKind] = useState<ResourceKind | null>(roomId ? null : initialKind);
  const [title, setTitle] = useState(!roomId && initialKind ? initialKind === 'document' ? 'Shared document' : 'Presentation' : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let disposed = false;
    resourceRequest<{ resources: ResourceSummary[] }>({ action: 'list', roomId }).then(result => {
      if (!disposed) setItems(result.resources);
    }).catch(cause => { if (!disposed) setError(cause.message); });
    return () => { disposed = true; };
  }, [roomId]);
  const choose = async (id: string) => {
    setBusy(true); setError('');
    try { await onSelect(id); } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  };
  const button = 'flex min-h-11 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-950 disabled:opacity-40';
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={button} aria-pressed={kind === 'document'} disabled={busy || disabled} onClick={() => { setKind('document'); setTitle('Shared document'); }}><FileText size={18} aria-hidden />Shared document</button>
      <button type="button" className={button} aria-pressed={kind === 'presentation'} disabled={busy || disabled} onClick={() => { setKind('presentation'); setTitle('Presentation'); }}><Presentation size={18} aria-hidden />Presentation</button>
    </div>
    {kind ? <form className="flex flex-wrap items-end gap-2" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setError('');
      try {
        const { resource } = await resourceRequest<{ resource: ResourceRecord }>({ action: 'create', kind, title, roomId });
        setItems(previous => [resource, ...previous]); setKind(null); await onSelect(resource.id);
      } catch (cause) { setError((cause as Error).message); }
      finally { setBusy(false); }
    }}>
      <label className="min-w-0 flex-1 text-xs font-semibold text-slate-700">Title<input autoFocus maxLength={160} required className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" value={title} onChange={event => setTitle(event.target.value)} /></label>
      <button type="submit" className={button} disabled={busy || disabled || !title.trim()}>{roomId ? 'Launch' : 'Create'}</button>
      <button type="button" className="min-h-11 px-2 text-sm" onClick={() => setKind(null)} disabled={busy}>Cancel</button>
    </form> : null}
    {items.length ? <label className="block text-sm font-semibold text-slate-800">Saved documents &amp; presentations
      <select className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm font-normal" value="" disabled={busy || disabled} onChange={event => { if (event.target.value) void choose(event.target.value); }}>
        <option value="">Choose saved…</option>{items.map(item => <option key={item.id} value={item.id}>{item.title} · {item.kind === 'document' ? 'Document' : 'Presentation'}</option>)}
      </select>
    </label> : null}
    {error ? <p role="alert" className="text-sm text-red-800">{error}</p> : null}
    {roomId ? <Link href="/teacher/classroom-activities" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center text-sm font-semibold text-teal-800 underline">Prepare before class ↗</Link> : null}
  </div>;
}
