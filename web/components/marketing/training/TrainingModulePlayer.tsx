"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { ChangeEvent } from "react";
import {
  CHECK_QUESTIONS, CLASSIFICATIONS, CLASSIFICATION_LABELS, completedSteps, exportTrainingPlan,
  freshTrainingDraft, OPEN_CHECKS, parseTrainingDraft, PLAN_FIELDS, planComplete, planTiming,
  RUBRIC, RUBRIC_LEVELS, SCENARIO, TIMING_FIELDS, TRAINING_DRAFT_KEY, TRAINING_STEPS,
  type ChoiceQuestion, type TrainingDraft,
} from "@/lib/marketing/teacher-training-player";
import { TEACHER_TRAINING_PATH } from "@/lib/marketing/teacher-training";
import { TrainingDiscussion } from "./TrainingDiscussion";
import { MODULE_ONE_OUTCOMES } from "@/lib/marketing/teacher-training-module-one";

const UPDATE_EVENT = "wke-training-draft-update";
let ephemeralDraft: string | null = null;
let useEphemeral = false;
const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  window.addEventListener(UPDATE_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(UPDATE_EVENT, notify);
  };
};
const read = () => {
  if (useEphemeral) return ephemeralDraft;
  try { return localStorage.getItem(TRAINING_DRAFT_KEY); } catch { return ephemeralDraft; }
};
const readServer = () => null;
const clientReady = () => true;
const serverNotReady = () => false;
const persist = (draft: TrainingDraft) => {
  const data = JSON.stringify(draft);
  ephemeralDraft = data;
  try {
    localStorage.setItem(TRAINING_DRAFT_KEY, data);
    useEphemeral = false;
  } catch { useEphemeral = true; }
  window.dispatchEvent(new Event(UPDATE_EVENT));
  return !useEphemeral;
};

const primary = "inline-flex min-h-12 items-center justify-center rounded-xl bg-[#216580] px-5 py-2.5 font-bold text-white hover:bg-[#164c64] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580] disabled:cursor-not-allowed disabled:bg-[#71848b]";
const secondary = "inline-flex min-h-12 items-center justify-center rounded-xl border border-[#b7cece] bg-white px-4 py-2.5 font-bold text-[#21546b] hover:bg-[#edf5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580]";
const fieldClass = "mt-2 w-full min-w-0 rounded-xl border border-[#a9c0c0] bg-white px-3 py-2.5 text-base font-normal text-[#213c47] placeholder:text-[#75898e] focus:outline-2 focus:outline-offset-2 focus:outline-[#216580]";
const card = "min-w-0 rounded-2xl border border-[#dbe4e1] bg-[#f8faf8] p-4 sm:p-5";
const textTone = "text-sm leading-relaxed text-[#48616b]";

function TextPrompt({ id, title, help, value, onChange, rows = 3 }: {
  id: string; title: string; help?: string; value: string; onChange: (v: string) => void; rows?: number;
}) {
  return <div className="min-w-0">
    <label htmlFor={id} className="block text-base font-bold text-[#243f4e]">{title}</label>
    {help && <p id={id + "-help"} className={`mt-1 ${textTone}`}>{help}</p>}
    <textarea id={id} rows={rows} maxLength={3000} className={fieldClass} value={value} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)} aria-describedby={help ? id + "-help" : undefined} />
  </div>;
}

function Choice({ group, question, value, onChange }: {
  group: string; question: ChoiceQuestion; value?: number; onChange: (i: number) => void;
}) {
  const selected = value === undefined ? undefined : question.options[value];
  return <fieldset className={card}>
    <legend className="sr-only">{question.prompt}</legend>
    <p className="font-bold text-[#223e4d]">{question.prompt}</p>
    <div className="mt-3 grid gap-2">
      {question.options.map((option, i) => <label key={i} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-relaxed hover:bg-[#edf4f1] ${value === i ? "border-[#3c7e8a] bg-[#e6f1ee]" : "border-[#cbd9d9] bg-white"}`}>
        <input type="radio" name={group} checked={value === i} onChange={() => onChange(i)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#216580]" />
        <span>{option.label}</span>
      </label>)}
    </div>
    {selected && <div role="status" className={`mt-3 rounded-xl border p-3 text-sm leading-relaxed ${selected.correct ? "border-[#b7d5bd] bg-[#eaf4e9] text-[#2d5940]" : "border-[#dfd4bc] bg-[#faf4e6] text-[#624c29]"}`}>
      <p className="font-bold">{selected.correct ? "Good choice" : "Think about this"}</p>
      <p className="mt-1">{selected.feedback}</p>
    </div>}
  </fieldset>;
}

function PlanBuilder({ draft, patch }: { draft: TrainingDraft; patch: (change: Partial<TrainingDraft>) => void }) {
  const timing = planTiming(draft);
  const filled = PLAN_FIELDS.filter(({ key }) => draft.plan[key].trim()).length;
  return <div className="space-y-4">
    <div className={card}>
      <span className="rounded-full bg-[#d9e9e5] px-3 py-1 text-xs font-bold text-[#325a52]">Portfolio assignment A01</span>
      <p className="mt-3 font-bold">Make a communication activity for a fictional learner.</p>
      <p className={`mt-2 ${textTone}`}>Choose daily routines, market shopping, school objects or an appropriate theme. Your learner should ask and answer one question for a meaningful reason. Use fictional details only; never enter a real child’s name or identifying information.</p>
      <details className="mt-3 rounded-xl border border-[#d0dfd9] bg-white p-3"><summary className="cursor-pointer font-bold text-[#216580]">See a worked example</summary><p className={`mt-2 ${textTone}`}>A fictional A1 learner asks and answers about hidden morning times using a picture bank. Model for 2 minutes, practise for 2, exchange hidden choices for 4, then check with fresh choices and give feedback for 2.</p></details>
    </div>
    <div className="rounded-2xl border border-[#dbe4e1] bg-white p-4 sm:p-5">
      <div className="mb-5 flex items-center justify-between gap-3"><h3 className="font-bold">Your activity</h3><span className="text-xs font-bold text-[#526d69]">{filled} / {PLAN_FIELDS.length} fields</span></div>
      <div className="grid gap-5 sm:grid-cols-2">
        {PLAN_FIELDS.map(({ key, title, help }) => <TextPrompt key={key} id={"plan-" + key} title={title} help={help} value={draft.plan[key]} onChange={value => patch({ plan: { ...draft.plan, [key]: value } })} />)}
      </div>
    </div>
    <fieldset className={card}>
      <legend className="sr-only">Timing for the ten-minute activity</legend>
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold">Lesson timing</h3><span role="status" className={`rounded-full px-3 py-1 text-sm font-bold ${timing.valid ? "bg-[#deeee2] text-[#315b43]" : "bg-[#faeacb] text-[#725020]"}`}>{timing.total} / 10 min</span></div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TIMING_FIELDS.map(({ key, title }) => <label key={key} className="block min-w-0 text-sm font-semibold">{title}<input aria-label={title + " minutes"} type="number" inputMode="numeric" min="1" max="10" step="1" value={draft.timing[key]} onChange={e => patch({ timing: { ...draft.timing, [key]: e.target.value.slice(0,4) } })} className={fieldClass} /></label>)}
      </div>
      <p className={`mt-3 ${textTone}`}>{timing.valid ? "Your timing fits the ten-minute activity." : "Enter whole minutes (1–10) for each step. The total needs to be exactly ten minutes."}</p>
    </fieldset>
    <p className={textTone}>Optional materials: <Link href="/resources/daily-routines" className="font-semibold text-[#216580] underline">Daily Routines pictures</Link> or <Link href="/resources/daily-routines/morning-routines" className="font-semibold text-[#216580] underline">Morning Routines digital practice</Link>. Keep a separate speaking check.</p>
  </div>;
}

function downloadPlan(draft: TrainingDraft) {
  const file = new Blob([exportTrainingPlan(draft)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "WKE-A01-lesson-plan.txt";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Review({ draft, patch, onStep }: { draft: TrainingDraft; patch: (change: Partial<TrainingDraft>) => void; onStep: (step: number) => void }) {
  return <div className="space-y-4">
    <div className={card}><h3 className="font-bold">Your portfolio piece</h3>
      <p className={`mt-2 ${textTone}`}>{planComplete(draft) ? "A01 includes all plan fields and ten minutes of timing. Review its quality using the indicators below." : "A01 is still a draft. Add the missing fields or fix timing before finishing."}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" className={secondary} onClick={() => onStep(3)}>Edit A01 plan</button><button type="button" className={primary} onClick={() => downloadPlan(draft)}>Download A01 plan</button></div>
    </div>
    <div className={card}><h3 className="font-bold">Self-assess your work</h3><p className={`mt-1 ${textTone}`}>Not yet = evidence absent; Developing = evidence needs a meaningful correction; Ready to try = aligned, usable evidence. This is your own review, not an accredited assessment.</p>
      <div className="mt-4 space-y-4">
        {RUBRIC.map((item, i) => <fieldset key={item.title} className="min-w-0 rounded-xl border border-[#d0dfda] bg-white p-3"><legend className="sr-only">{item.title}</legend><p className="font-bold">{i + 1}. {item.title}</p><p className={`mt-1 ${textTone}`}>{item.evidence}</p><div className="mt-3 flex flex-wrap gap-2">
          {RUBRIC_LEVELS.map(level => <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${draft.rubric[i] === level ? "border-[#3c7e8a] bg-[#e4f1ec]" : "border-[#ccd9d9]"}`} key={level}><input type="radio" name={"rubric-" + i} className="h-4 w-4 accent-[#216580]" checked={draft.rubric[i] === level} onChange={() => patch({ rubric: { ...draft.rubric, [i]: level } })} />{level}</label>)}
        </div></fieldset>)}
      </div>
    </div>
    {draft.opening.trim() && <div className={card}><p className="text-xs font-bold uppercase tracking-wider text-[#526d69]">Your starting reflection</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{draft.opening}</p></div>}
    <TextPrompt id="final-reflection" title="What changed in your thinking? What will you revise?" help="Write one strength and one concrete improvement, revise A01 if needed, and mark your revised plan A01 v2 in your notes. You may ask a consenting adult peer for feedback. No submission or peer sharing is required." value={draft.reflection} onChange={reflection => patch({ reflection })} rows={4} />
    <details className={card}><summary className="cursor-pointer font-bold text-[#216580]">Optional expert reading & viewing</summary><ul className="mt-3 space-y-3 text-sm text-[#216580]">
      <li><a target="_blank" rel="noopener noreferrer" className="underline" href="https://www.teachingenglish.org.uk/professional-development/teachers/managing-lesson/teaching-speaking-unit-9-fluency">British Council: Teaching speaking – fluency</a></li>
      <li><a target="_blank" rel="noopener noreferrer" className="underline" href="https://www.coe.int/en/web/portfolio/the-common-european-framework-of-reference-for-languages-learning-teaching-assessment-cefr-">Council of Europe CEFR overview</a></li>
      <li><a target="_blank" rel="noopener noreferrer" className="underline" href="https://www.cambridgeenglish.org/educators-organisations/professional-development/teaching-framework/learning/">Cambridge English Teaching Framework</a></li>
      <li><a target="_blank" rel="noopener noreferrer" className="underline" href="https://www.teachingenglish.org.uk/professional-development/teachers/planning-lessons-and-courses">British Council lesson planning resources</a></li>
    </ul></details>
  </div>;
}

function StepContent({ draft, patch, onStep }: { draft: TrainingDraft; patch: (change: Partial<TrainingDraft>) => void; onStep: (step: number) => void }) {
  switch (draft.step) {
    case 0:
      return <div className="space-y-5">
        <div className="rounded-2xl bg-[#eaf3ef] p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#416d64]">A quick thought experiment</p>
          <p className="mt-2 text-xl font-extrabold sm:text-2xl">You recognize the word, but can’t use it in a conversation.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-white p-4"><p className="text-xs font-semibold text-[#52727a]">Knowing English</p><p className="mt-2 text-lg font-bold">water</p><p className={`mt-2 ${textTone}`}>Recognize a word or recall a rule.</p></div><div className="rounded-xl bg-[#d9e9e4] p-4"><p className="text-xs font-semibold text-[#365e53]">Using English</p><p className="mt-2 text-lg font-bold">“I’d like some water, please.”</p><p className={`mt-2 ${textTone}`}>Communicate for a purpose and understand a response.</p></div></div>
        </div>
        <TextPrompt id="opening-reflection" title="What helped you move from recognizing a language to actually using it?" help="Think of your own experience. One or two sentences is enough. You will revisit this response at the end." value={draft.opening} onChange={opening => patch({ opening })} />
        <TrainingDiscussion key="m01-learning-reflection" promptId="m01-learning-reflection" />
        <details className={card}><summary className="cursor-pointer font-bold text-[#216580]">What will I learn?</summary><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{MODULE_ONE_OUTCOMES.map(outcome => <li key={outcome}>{outcome}</li>)}</ul></details>
      </div>;
    case 1:
      return <div className="space-y-4">
        <div className={card}><h3 className="font-bold">ESL and EFL are contexts, not ability levels</h3><p className={`mt-2 ${textTone}`}>ESL often means learning English alongside another language in an English-speaking environment; EFL often means learning in a community where another language predominates. Online tutors may teach both. Ask about strengths, goals and access needs instead of assuming a learner’s ability or treating other languages as deficits.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">{CLASSIFICATION_LABELS.map((label,i) => <div className="rounded-xl border border-[#d3e1dc] bg-white p-3 text-sm" key={label}><p className="font-bold">{label}</p><p className="mt-1 text-[#516974]">{["Show the meaning and a useful example.","Rehearse with appropriate support.","Exchange information or achieve a goal."][i]}</p></div>)}</div>
        </div>
        <p className="font-bold">Classify these three activities.</p>
        {CLASSIFICATIONS.map((item, i) => <Choice key={i} group={"classify-" + i} question={{ prompt: item.prompt, options: CLASSIFICATION_LABELS.map((label, option) => ({ label, correct: option === item.answer, feedback: item.explanation })) }} value={draft.categories[i]} onChange={answer => patch({ categories: { ...draft.categories, [i]: answer } })} />)}
        <TextPrompt id="notice-reflection" title="If a learner can repeat a phrase, what extra evidence would show they can use it?" value={draft.notice} onChange={notice => patch({ notice })} />
      </div>;
    case 2:
      return <div className="space-y-4">
        <div className="rounded-2xl border border-[#d0e1d8] bg-[#e9f2ea] p-4"><p className="text-xs font-bold uppercase tracking-wider text-[#416557]">Fictional classroom scenario</p><p className="mt-2 font-bold">A 10-year-old A1 learner · Daily routines</p><p className={`mt-1 ${textTone}`}>Target: “What time do you ___?” / “I ___ at ___.” Choose your next teaching move, then use its feedback to think about the next decision.</p></div>
        {SCENARIO.map((q, i) => (i === 0 || SCENARIO.slice(0, i).every((_, j) => draft.scenario[j] !== undefined)) && <Choice key={i} group={"scenario-" + i} question={q} value={draft.scenario[i]} onChange={answer => patch({ scenario: { ...draft.scenario, [i]: answer } })} />)}
        <TrainingDiscussion key="m01-classroom-approach" promptId="m01-classroom-approach" />
        <details className={card}><summary className="cursor-pointer font-bold text-[#216580]">Worked example: My morning (10 minutes)</summary><ol className="mt-3 space-y-2 text-sm text-[#405a65]">{["0–2: Show three routine pictures and model each phrase.", "2–4: Match routines to times and rehearse with a sentence frame.", "4–8: Alternate asking and answering about hidden times.", "8–10: Use fresh choices for one independent question and one answer; give feedback."].map(s => <li key={s}>{s}</li>)}</ol><p className={`mt-3 ${textTone}`}>With weak audio, use typed questions or pictures, then revisit spoken practice. Allow thinking time or a choice if needed; for older beginners use an age-appropriate timetable.</p></details>
      </div>;
    case 3: return <PlanBuilder draft={draft} patch={patch} />;
    case 4:
      return <div className="space-y-4">
        <p className={textTone}>Try independently first. Choose an answer to reveal feedback. Open responses have model examples, not automated grading.</p>
        {CHECK_QUESTIONS.map((q, i) => <Choice key={i} group={"check-" + i} question={q} value={draft.checkChoices[i]} onChange={answer => patch({ checkChoices: { ...draft.checkChoices, [i]: answer } })} />)}
        {OPEN_CHECKS.map(({ prompt, example }, i) => <div key={i} className={card}><TextPrompt id={"check-open-" + i} title={(i + 3) + ". " + prompt} value={draft.checkOpen[i] || ""} onChange={answer => patch({ checkOpen: { ...draft.checkOpen, [i]: answer } })} /><details className="mt-3 rounded-xl border border-[#c9d9d2] bg-white p-3"><summary className="cursor-pointer font-bold text-[#216580]">Compare with an example</summary><p className={`mt-2 ${textTone}`}>{example}</p></details></div>)}
        <TrainingDiscussion key="m01-lesson-repair" promptId="m01-lesson-repair" />
      </div>;
    case 5: return <Review draft={draft} patch={patch} onStep={onStep} />;
    default: return null;
  }
}

export function TrainingModulePlayer() {
  const ready = useSyncExternalStore(subscribe, clientReady, serverNotReady);
  const raw = useSyncExternalStore(subscribe, read, readServer);
  const draft = parseTrainingDraft(raw);
  const [storageError, setStorageError] = useState(false);
  const [resetPrompt, setResetPrompt] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const focusNextStep = useRef(false);
  const stepsDone = completedSteps(draft);
  const done = stepsDone.filter(Boolean).length;
  const current = TRAINING_STEPS[draft.step];

  function patch(change: Partial<TrainingDraft>) {
    const updated = { ...draft, ...change };
    if (!completedSteps(updated).every(Boolean)) updated.finished = false;
    setStorageError(!persist(updated));
  }
  function goto(step: number) {
    if (step !== draft.step) focusNextStep.current = true;
    patch({ step });
  }
  useEffect(() => {
    if (focusNextStep.current) {
      focusNextStep.current = false;
      stepHeading.current?.focus({ preventScroll: true });
      stepHeading.current?.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }, [draft.step]);
  useEffect(() => {
    // Preserve bookmarks to the original public reading sections.
    const revealGuide = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      const guide = document.getElementById("module-guide");
      if (guide instanceof HTMLDetailsElement && target && guide.contains(target)) {
        guide.open = true;
        target.scrollIntoView({ behavior: "instant", block: "start" });
      }
    };
    revealGuide();
    window.addEventListener("hashchange", revealGuide);
    return () => window.removeEventListener("hashchange", revealGuide);
  }, []);

  return <div id="guided-player" inert={!ready} aria-busy={!ready} className="mt-3 grid min-w-0 gap-3 lg:mt-5 lg:gap-4 lg:grid-cols-[minmax(13.5rem,0.85fr)_minmax(0,2.7fr)]">
    <aside className="min-w-0 lg:self-start lg:sticky lg:top-24">
      <nav aria-label="Learning steps" className="rounded-2xl border border-[#d6e1dc] bg-white p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wider text-[#536b6e]">Your progress</p><span className="text-xs font-bold text-[#315f54]">{done} / 6</span></div>
        <div role="progressbar" aria-label="Module work completed" aria-valuemin={0} aria-valuemax={6} aria-valuenow={done} className="mt-3 h-2 overflow-hidden rounded-full bg-[#e4ece8]"><div className="h-full rounded-full bg-[#609481]" style={{ width: (done / 6 * 100) + "%" }} /></div>
        <ol className="mt-2 grid grid-cols-6 gap-1 lg:mt-3 lg:grid-cols-1 lg:gap-2">
          {TRAINING_STEPS.map((step, i) => <li className="min-w-0" key={step.id}><button type="button" aria-current={i === draft.step ? "step" : undefined} onClick={() => goto(i)} className={`flex h-full min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center text-[11px] font-semibold leading-tight hover:bg-[#e9f3f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580] lg:flex-row lg:justify-start lg:gap-3 lg:p-3 lg:text-left lg:text-sm ${i === draft.step ? "border-[#9ec6c0] bg-[#e7f2ed] text-[#254f49]" : "border-transparent text-[#4f6770]"}`}><span className={`grid h-7 w-7 shrink-0 place-content-center rounded-full text-xs font-bold ${stepsDone[i] ? "bg-[#d4e9da] text-[#2f5c43]" : "bg-[#e7edef] text-[#45626b]"}`} aria-hidden="true">{stepsDone[i] ? "✓" : i + 1}</span><span className="sr-only lg:not-sr-only lg:min-w-0 lg:break-words">{step.title}<span className="hidden text-xs font-normal lg:block">{step.minutes} min</span><span className="sr-only">{stepsDone[i] ? ", completed" : ", not completed"}</span></span></button></li>)}
        </ol>
      </nav>
      <div className="mt-3 hidden rounded-xl border border-[#d6e1dc] bg-white p-4 lg:block"><p className="text-xs font-semibold leading-relaxed text-[#506b70]">No account needed. Drafts are saved on this browser only, not in your account.</p><button type="button" className="mt-3 text-sm font-semibold text-[#216580] underline underline-offset-2" onClick={() => setResetPrompt(true)}>Clear local draft</button></div>
    </aside>
    <section aria-labelledby="step-heading" className="min-w-0 rounded-2xl border border-[#d6e1dc] bg-white shadow-sm">
      <div className="p-4 sm:p-7">
        {draft.finished && <div role="status" className="mb-4 rounded-xl border border-[#b9d4c0] bg-[#e8f3e9] p-4"><p className="font-bold text-[#315b43]">Module 1 completed on this browser</p><p className={`mt-1 ${textTone}`}>Keep reviewing your portfolio. Module 2 is coming soon.</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => downloadPlan(draft)} className={secondary}>Download A01 plan</button><a href={TEACHER_TRAINING_PATH} className={secondary}>Back to course</a></div><p className={`mt-3 ${textTone}`}>Want to try teaching online? <Link href="/teacher/signup" className="font-bold text-[#216580] underline">Start free Teacher Beta</Link> (one teacher, up to three students). This private draft stays on this device; export it to keep a copy.</p></div>}
        <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wider text-[#416b67]">Step {draft.step + 1} of 6</p><span className="rounded-full bg-[#edf2ef] px-3 py-1 text-xs font-bold text-[#486668]">{current.minutes} minutes</span></div>
        <h2 id="step-heading" ref={stepHeading} tabIndex={-1} className="mt-3 scroll-mt-28 text-2xl font-extrabold leading-tight tracking-tight text-[#1c4253] focus:outline-none sm:text-3xl">{current.heading}</h2>
        <div className="mt-5"><StepContent draft={draft} patch={patch} onStep={goto} /></div>
        {resetPrompt && <div role="alert" className="mt-5 rounded-xl border border-[#d9b99b] bg-[#faf3e9] p-4"><p className="font-bold">Clear this device’s Module 1 work?</p><p className={`mt-1 ${textTone}`}>Save your A01 plan first if you want to keep it. This clears only the training draft on this browser.</p><div className="mt-3 flex flex-wrap gap-2"><button className={secondary} type="button" onClick={() => setResetPrompt(false)}>Keep my draft</button><button className={primary} type="button" onClick={() => { setStorageError(!persist(freshTrainingDraft())); setResetPrompt(false); }}>Clear draft</button></div></div>}
        <p aria-live="polite" className="mt-5 text-xs text-[#526b71]">{storageError ? "Storage unavailable. Work may be lost on refresh; download your plan." : "Drafts stay on this browser. No account or cloud sync needed."}</p>
        <button type="button" className="mt-2 text-sm font-semibold text-[#216580] underline underline-offset-2 lg:hidden" onClick={() => setResetPrompt(true)}>Clear local draft</button>
        {draft.step === 5 && !stepsDone.every(Boolean) && <div className="mt-4 rounded-xl bg-[#f5f0e8] p-3 text-sm"><p className="font-bold">Complete these activities to finish:</p><div className="mt-2 flex flex-wrap gap-2">{TRAINING_STEPS.map((step, i) => !stepsDone[i] && <button key={step.id} className="min-h-10 rounded-lg border border-[#d5cfc0] bg-white px-3 font-semibold text-[#205b71]" type="button" onClick={() => goto(i)}>{step.title}</button>)}</div></div>}
      </div>
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-[#d6e1dc] bg-[#f8faf8] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7">
        <button type="button" className={secondary + " disabled:cursor-not-allowed disabled:opacity-50"} disabled={draft.step === 0} onClick={() => goto(draft.step - 1)}>← Back</button>
        {draft.step === 3 && <button type="button" className={secondary} onClick={() => downloadPlan(draft)}>Download draft</button>}
        {draft.step < TRAINING_STEPS.length - 1 ? <button type="button" className={primary + " ml-auto"} onClick={() => goto(draft.step + 1)}>Continue →</button> :
          <button type="button" className={primary + " ml-auto"} disabled={!stepsDone.every(Boolean) || draft.finished} onClick={() => { patch({ finished: true }); stepHeading.current?.scrollIntoView({ behavior: "instant", block: "start" }); }}>{draft.finished ? "Completed" : "Finish module"}</button>}
      </div>
    </section>
  </div>;
}
