"use client";

import Link from "next/link";
import { useState } from "react";
import { BetaQuizPreview } from "./BetaQuizPreview";
import { buildBetaQuickQuiz, SAMPLE_BETA_QUIZ, type QuickQuizInput } from "@/lib/teacher-access/quick-quiz";

const blankQuestion = (): QuickQuizInput["questions"][number] => ({ question: "", options: ["", "", ""], correctIndex: 0 });
const inputClass = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm";

export function BetaQuickQuizEditor() {
  const [quiz, setQuiz] = useState<QuickQuizInput>({ title: "", objective: "", successCriteria: "", questions: [blankQuestion()] });
  const [preview, setPreview] = useState<ReturnType<typeof buildBetaQuickQuiz> | null>(null);
  const [bankId, setBankId] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ bankPath: string; playPath: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function patchQuestion(index: number, patch: Partial<QuickQuizInput["questions"][number]>) {
    setQuiz({ ...quiz, questions: quiz.questions.map((question, i) => i === index ? { ...question, ...patch } : question) });
    setPreview(null); setSaved(null);
  }
  function build() {
    try { const result = buildBetaQuickQuiz(quiz, bankId || "teacher-beta-quick-quiz"); setError(""); return result; }
    catch (cause) {
      const message = cause && typeof cause === "object" && "issues" in cause
        ? (cause as { issues: Array<{ message: string }> }).issues[0]?.message
        : cause instanceof Error ? cause.message : null;
      setError(message || "Complete the quiz before previewing or saving."); return null;
    }
  }
  async function save() {
    const document = build();
    if (!document) return;
    setBusy(true);
    try {
      const response = await fetch("/api/studio/activities", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(bankId ? { id: bankId } : {}), ...document, format: "multiple_choice",
          source: { via: "teacher_beta_quick_quiz" } }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error || "The quiz could not be saved.");
      setBankId(payload.id);
      setSaved({ bankPath: payload.bankPath, playPath: payload.playPath });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The quiz could not be saved. Try again."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => { setQuiz(structuredClone(SAMPLE_BETA_QUIZ)); setBankId(null); setPreview(null); setSaved(null); }} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold">Start with the food-word example</button>
        <Link href="/teacher/activity-builder/quizzes" className="self-center text-sm font-semibold underline">Open all quiz tools</Link>
      </div>
      <fieldset disabled={busy} className="space-y-4 rounded-xl border bg-white p-5">
        <legend className="px-2 font-bold">1. Decide what students should learn</legend>
        {(["title", "objective", "successCriteria"] as const).map((key) => (
          <label key={key} className="block text-sm font-semibold">
            {key === "title" ? "Quiz title" : key === "objective" ? "Learning objective" : "Success criteria"}
            <input required className={inputClass} maxLength={key === "title" ? 120 : 500} value={quiz[key]}
              onChange={(event) => { setQuiz({ ...quiz, [key]: event.target.value }); setPreview(null); setSaved(null); }} />
          </label>
        ))}
      </fieldset>
      <section className="space-y-4" aria-label="Quiz questions">
        <h2 className="text-lg font-bold">2. Write one to ten short questions</h2>
        {quiz.questions.map((question, index) => (
          <fieldset disabled={busy} key={index} className="space-y-3 rounded-xl border bg-white p-5">
            <legend className="px-2 font-bold">Question {index + 1}</legend>
            <label className="block text-sm font-semibold">Question
              <input className={inputClass} maxLength={500} value={question.question} onChange={(event) => patchQuestion(index, { question: event.target.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className="block text-sm font-semibold">Answer {optionIndex + 1}
                  <input className={inputClass} maxLength={200} value={option} onChange={(event) => {
                    const options = [...question.options] as [string, string, string]; options[optionIndex] = event.target.value; patchQuestion(index, { options });
                  }} />
                </label>
              ))}
            </div>
            <label className="block text-sm font-semibold">Correct answer
              <select className={inputClass} value={question.correctIndex} onChange={(event) => patchQuestion(index, { correctIndex: Number(event.target.value) })}>
                {question.options.map((_, i) => <option key={i} value={i}>Answer {i + 1}</option>)}
              </select>
            </label>
            {quiz.questions.length > 1 ? <button type="button" className="text-sm font-semibold underline" onClick={() => {
              setQuiz({ ...quiz, questions: quiz.questions.filter((_, i) => i !== index) }); setPreview(null); setSaved(null);
            }}>Remove question {index + 1}</button> : null}
          </fieldset>
        ))}
        <button type="button" disabled={busy || quiz.questions.length >= 10} onClick={() => { setQuiz({ ...quiz, questions: [...quiz.questions, blankQuestion()] }); setPreview(null); setSaved(null); }} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50">Add a question</button>
      </section>
      {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">3. Preview, save, and assign</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => setPreview(build())} className="rounded-lg border bg-white px-4 py-2 font-semibold">Preview as a student</button>
          <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : bankId ? "Save changes" : "Save to my activities"}</button>
        </div>
        {preview ? <BetaQuizPreview key={JSON.stringify(preview.pack)} pack={preview.pack} /> : null}
        {saved ? <div role="status" className="space-y-2 rounded-xl border border-teal-200 bg-teal-50 p-4">
          <p className="font-semibold">Saved to your private activities.</p>
          <p className="text-sm">Open the activity bank, choose this quiz, and select Assign homework for your class.</p>
          <Link href={saved.bankPath} className="inline-block font-semibold underline">Open saved quiz and assign</Link>
        </div> : null}
      </section>
    </div>
  );
}
