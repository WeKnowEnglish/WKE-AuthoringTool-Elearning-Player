'use client';
import { useRef, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ResourceWorkspace } from './ResourceWorkspace';

export function RoomResourceStage({ id, roomId, host, slideIndex, slideId, slideContentRevision, onSlide, onClose, children }: {
  id: string | null; roomId: string; host: boolean; slideIndex: number; slideId?: string | null; slideContentRevision?: number; children?: ReactNode;
  onSlide: (index: number, slideId?: string) => Promise<void>; onClose: () => Promise<void>;
}) {
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const closePending = useRef(false);
  const visible = saving ?? id;
  if (!visible) return <>{children}</>;
  return <div className="flex min-h-0 min-w-0 flex-1 flex-col">
    {id !== visible ? <p role="status" className="p-2 text-sm">Finishing your save before opening the next activity…</p> : null}
    {error?.id === visible ? <p role="alert" className="p-2 text-sm text-red-800">{error.message}</p> : null}
    <ResourceWorkspace key={visible} id={visible} roomId={roomId} host={host} slideIndex={slideIndex} slideId={slideId} slideContentRevision={slideContentRevision} onPending={pending => setSaving(pending ? visible : null)}
      onSlide={(index, targetId) => id === visible ? onSlide(index, targetId) : Promise.resolve()}
      actions={host ? <button type="button" title="Choose another activity" aria-label="Choose another activity" disabled={Boolean(saving) || closing}
        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-40"
        onClick={() => {
          if (closePending.current) return;
          closePending.current = true; setClosing(true); setError(null);
          void onClose().then(() => setError(null)).catch(cause => setError({ id: visible, message: cause.message }))
            .finally(() => { closePending.current = false; setClosing(false); });
        }}><ArrowLeft size={17} /></button> : null} />
  </div>;
}
