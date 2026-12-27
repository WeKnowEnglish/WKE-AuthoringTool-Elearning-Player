'use client';
import { useState } from 'react';
import { ResourcePicker } from './ResourcePicker';
import { ResourceWorkspace } from './ResourceWorkspace';

export function ResourceLibrary() {
  const [id, setId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return <div className="grid min-h-[70dvh] min-w-0 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
    <aside className="rounded-2xl border border-slate-200 bg-white p-4"><h1 className="mb-3 text-xl font-bold text-slate-900">Classroom activities</h1>
      <p className="mb-4 text-sm text-slate-600">Prepare a document or slides here. Launch saved work from Choose activity in your classroom.</p>
      <ResourcePicker disabled={pending} onSelect={async next => setId(next)} />
    </aside>
    <main className="flex min-h-[32rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {id ? <ResourceWorkspace key={id} id={id} host onPending={setPending} /> : <p className="m-auto p-6 text-center text-sm text-slate-600">Create or open an activity to get ready for class.</p>}
    </main>
  </div>;
}
