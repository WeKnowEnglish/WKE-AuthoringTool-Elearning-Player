"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { LearningTrackLessonPlayerPack } from "@/lib/learning-tracks/parse-track-pack";
import { bankPathForStudioActivity } from "@/lib/studio-activities/paths";

export type TeacherTrackChoice = { id: string; name: string; description: string; pack: LearningTrackLessonPlayerPack };

export function TeacherPackShelf({ choices, publicPath, packName, cefr }: { choices: TeacherTrackChoice[]; publicPath: string; packName: string; cefr: string }) {
  const [saved, setSaved] = useState<Record<string,string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const running = useRef(false);
  async function save(choice: TeacherTrackChoice) {
    if (running.current || saved[choice.id]) return;
    running.current = true;
    setNotice(""); setBusy(choice.id);
    try {
      const response = await fetch("/api/studio/activities", {
        method: "POST", credentials: "same-origin", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({
          creation_key: choice.pack.id,
          format: "learning_track", title: choice.pack.title, pack: choice.pack,
          source: { via: "digital_pack_template", template: choice.pack.id },
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || typeof data.id !== "string") throw new Error(typeof data.error === "string" ? data.error : "Could not save this pack.");
      setSaved(prev => ({...prev, [choice.id]: data.id}));
      setNotice(`Saved ${choice.name}. Open My activities to choose a class.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this pack. Try again.");
    } finally { running.current = false; setBusy(null); }
  }
  return <main className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6">
    <header className="rounded-2xl border border-violet-200 bg-violet-50 p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-violet-950">{cefr} English · Digital pack</p>
      <h1 className="mt-1 text-2xl font-black">Assign {packName}</h1>
      <p className="mt-2 text-sm text-slate-700">Save one lesson or save all three as a single learning track. Then open My activities, select Assign, and choose a class.</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><Link className="inline-flex min-h-11 items-center font-bold text-violet-900 underline" href={publicPath}>Preview the practice and planning activities</Link><a download href={`/resources/digital-kit-guides/${choices[0]?.pack.pack_id}.md`} className="inline-flex min-h-11 items-center font-bold text-violet-900 underline">Download editable teacher notes</a></div>
    </header>
    <div className="grid gap-3 sm:grid-cols-2">
      {choices.map(choice => <section key={choice.id} className="rounded-xl border border-violet-200 bg-white p-4">
        <h2 className="font-black">{choice.name}</h2>
        <p className="mt-1 text-sm text-slate-700">{choice.description}</p>
        <p className="mt-2 text-sm font-bold text-violet-950">{choice.pack.beat_plan.length} activities · about {choice.pack.estimated_minutes} min</p>
        {saved[choice.id] ?
          <Link className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-violet-700 px-3 py-2 text-sm font-bold text-white"
            href={bankPathForStudioActivity(saved[choice.id]!)}>Open in My activities</Link> :
          <button type="button" aria-label={`Save ${choice.name} to My activities`} disabled={busy!==null}
            onClick={()=>void save(choice)} className="mt-3 min-h-11 rounded-lg bg-violet-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
            {busy===choice.id ? "Saving…" : "Save to My activities"}
          </button>}
      </section>)}
    </div>
    <p role="status" className="min-h-5 text-sm font-semibold text-violet-950">{notice}</p>
    <p className="text-sm text-slate-700">Use the Lesson 3 checklist to review the first performance and the revision. Open responses are not automatically graded.</p>
  </main>;
}
