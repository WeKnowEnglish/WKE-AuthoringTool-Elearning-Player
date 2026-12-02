"use client";

import Link from "next/link";
import { useState } from "react";
import { BetaQuizPreview } from "./BetaQuizPreview";
import { buildBetaQuickQuiz, SAMPLE_BETA_QUIZ } from "@/lib/teacher-access/quick-quiz";

const quiz = buildBetaQuickQuiz(SAMPLE_BETA_QUIZ, "teacher-beta-sample-food");
const learners = [
  { name: "Sam", participation: "Completed", evidence: "5 of 5 words", next: "Use two words in a preference sentence." },
  { name: "Linh", participation: "Completed", evidence: "3 of 5 words; confused bread and milk", next: "Revisit the two words with pictures, then ask again without labels." },
  { name: "Alex", participation: "Not started", evidence: "No response yet", next: "Check that Alex can open the activity before drawing a learning conclusion." },
];
export function BetaSampleClass() {
  const [preview, setPreview] = useState(false);
  const [assigned, setAssigned] = useState(false);
  const [results, setResults] = useState(false);
  return (
    <main className="mx-auto max-w-5xl space-y-5 py-6">
      <header className="rounded-xl border border-amber-300 bg-amber-50 p-5">
        <p className="text-sm font-bold text-amber-950">Practice only · fictional class and learners</p>
        <h1 className="mt-2 text-2xl font-bold">Your sample class</h1>
        <p className="mt-2 text-sm">Rehearse previewing, assigning, and reviewing an activity. These controls change this page only. They do not create student accounts, assignments, results, or rewards.</p>
      </header>
      <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold">1. Preview a short activity</h2>
        <p className="text-sm"><strong>Learning objective:</strong> {SAMPLE_BETA_QUIZ.objective}</p>
        <p className="text-sm"><strong>Success criteria:</strong> {SAMPLE_BETA_QUIZ.successCriteria}</p>
        <button type="button" onClick={() => setPreview(!preview)} className="rounded-lg border px-3 py-2 text-sm font-semibold">{preview ? "Close student preview" : "Preview as a student"}</button>
        {preview ? <BetaQuizPreview pack={quiz.pack} /> : null}
      </section>
      <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold">2. Try assigning to the sample class</h2>
        <p className="text-sm">Three fictional learners: Sam, Linh, and Alex.</p>
        <button type="button" disabled={assigned} onClick={() => setAssigned(true)} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{assigned ? "Sample activity assigned" : "Assign sample activity"}</button>
        {assigned ? <p role="status" className="text-sm text-teal-900">In a real class, enrolled learners would now open this task from their homework area.</p> : null}
      </section>
      <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="text-lg font-bold">3. Review and decide what to teach next</h2>
        <button type="button" disabled={!assigned} onClick={() => setResults(true)} className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50">Show fictional responses</button>
        {results ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold">Sample results · two completed; one not started</p>
            {learners.map((learner) => <article key={learner.name} className="rounded-lg border p-3">
              <h3 className="font-bold">{learner.name} · {learner.participation}</h3>
              <p className="mt-1 text-sm">{learner.evidence}</p><p className="mt-1 text-sm"><strong>Next teaching step:</strong> {learner.next}</p>
            </article>)}
            <p className="text-sm">A recognition quiz provides one piece of evidence. Check speaking separately; completion alone does not show mastery.</p>
          </div>
        ) : null}
      </section>
      <div className="flex flex-wrap gap-4">
        <Link href="/teacher/classes/new" className="rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white">Create my real class</Link>
        <Link href="/teacher/beta/create/quiz" className="self-center text-sm font-semibold underline">Adapt the sample quiz</Link>
        <button type="button" className="text-sm font-semibold underline" onClick={() => { setAssigned(false); setResults(false); setPreview(false); }}>Reset the rehearsal</button>
      </div>
    </main>
  );
}
