'use client';
import { useState, type ReactNode } from 'react';
import { ResourceWorkspace } from './ResourceWorkspace';

export function RoomResourceStage({ id, roomId, host, slideIndex, onSlide, onClose, children }: {
  id: string | null; roomId: string; host: boolean; slideIndex: number; children?: ReactNode;
  onSlide: (index: number) => Promise<void>; onClose: () => Promise<void>;
}) {
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const visible = saving ?? id;
  if (!visible) return <>{children}</>;
  return <div className="flex min-h-0 min-w-0 flex-1 flex-col">
    {host ? <div className="flex shrink-0 justify-end p-1"><button type="button" disabled={Boolean(saving)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 disabled:opacity-40" onClick={() => void onClose().catch(cause => setError(cause.message))}>Choose another activity</button></div> : null}
    {id !== visible ? <p role="status" className="p-2 text-sm">Finishing your save before opening the next activity…</p> : null}
    {error ? <p role="alert" className="p-2 text-sm text-red-800">{error}</p> : null}
    <ResourceWorkspace key={visible} id={visible} roomId={roomId} host={host} slideIndex={slideIndex} onPending={pending => setSaving(pending ? visible : null)}
      onSlide={index => id === visible ? onSlide(index) : Promise.resolve()} />
  </div>;
}
