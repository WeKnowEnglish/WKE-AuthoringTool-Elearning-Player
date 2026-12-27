"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";
import { publicPageGroup } from "@/lib/traffic/conversion";

const WAKE = "I wake up.";
const BRUSH = "I brush my teeth.";
const BREAKFAST = "I eat breakfast.";

// WKE-owned art from routines-1, routines-4 and routines-6 in the starter
// vocabulary, copied to public/ so the sample only requests same-origin media.
const routineQuestions = [
  { image: "wake-up", clue: "A child sits up in bed, stretching and yawning.", options: [BRUSH, WAKE, BREAKFAST], answer: WAKE },
  { image: "brush-my-teeth", clue: "A child holds a toothbrush to his mouth and carries a cup.", options: [BRUSH, BREAKFAST, WAKE], answer: BRUSH },
  { image: "eat-breakfast", clue: "A child lifts a spoon from a bowl of cereal at the table.", options: [WAKE, BRUSH, BREAKFAST], answer: BREAKFAST },
] as const;

export type PublicLessonSampleData = {
  id: string;
  title: string;
  intro: string;
  takeaway: string;
  completionTitle: string;
  lessonLabel: string;
  questions: readonly {
    image?: string;
    clue: string;
    prompt?: string;
    options: readonly string[];
    optionImages?: readonly (readonly string[])[];
    answer: string;
    retry?: string;
    feedback?: string;
    schedule?: { times: readonly string[]; rows: readonly (readonly (string | boolean)[])[] };
  }[];
};

const routines: PublicLessonSampleData = {
  id: "daily-routines-quiz",
  title: "Daily Routines Picture Quiz",
  intro: "Choose the sentence that matches each morning-action picture.",
  takeaway: "Now try saying a sentence about your own morning.",
  completionTitle: "You matched all three routines!",
  lessonLabel: "Get the Daily Routines lesson plans",
  questions: routineQuestions.map(question => ({ ...question, image: `/wke-preview/daily-routines/${question.image}.webp` })),
};

const actionStyle = "inline-flex min-h-12 items-center justify-center rounded-xl bg-violet-700 px-5 py-2.5 font-bold text-white hover:bg-violet-800 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700";

export function DailyRoutinesSample({ lessonHref = "/resources/daily-routines#teacher-lesson-plans" }: { lessonHref?: string } = {}) {
  return <PublicLessonSample quiz={routines} lessonHref={lessonHref} />;
}

/** Public classroom practice stays in memory; no responses or student data are saved. */
export function PublicLessonSample({ quiz, lessonHref = "#teacher-lesson-plans" }: { quiz: PublicLessonSampleData; lessonHref?: string }) {
  const questions = quiz.questions;
  const titleId = useId();
  const questionId = useId();
  const countId = useId();
  const focusTarget = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);
  const interacted = useRef(false);
  function markInteraction() {
    if (!interacted.current && publicPageGroup(window.location.pathname)) {
      interacted.current = true;
      trackTeacherConversion("activity_preview");
      trackTeacherConversion("activity_play");
    }
  }
  // This public sample never saves, posts, or tracks responses. Only the fixed activity-interaction milestone is recorded.
  const [index, setIndex] = useState(0);
  const [selection, setSelection] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const question = questions[index];
  const matched = question !== undefined && selection === question.answer;

  useEffect(() => {
    if (!shouldFocus.current) return;
    focusTarget.current?.focus();
    shouldFocus.current = false;
  }, [index]);

  function goTo(nextIndex: number) {
    shouldFocus.current = true;
    setSelection(null);
    setImageFailed(false);
    setIndex(nextIndex);
  }

  return (
    <section id={quiz.id} aria-labelledby={titleId} onClickCapture={e => { if (e.target instanceof Element && e.target.closest("button")) markInteraction(); }} className="scroll-mt-4 overflow-hidden rounded-2xl border border-violet-200 bg-white text-slate-950 shadow-xl">
      <div className="border-b border-violet-100 bg-violet-50 px-4 py-4 sm:flex sm:items-start sm:justify-between sm:gap-4 sm:px-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-violet-800">Play a classroom sample</p>
          <h2 id={titleId} className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">{quiz.title}</h2>
        </div>
        <p className="mt-2 text-sm font-semibold text-slate-700 sm:mt-1">{questions.length} questions · No sign-in</p>
      </div>
      {question ? (
        <div className="grid gap-4 p-4 sm:gap-6 sm:p-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
          <div className="flex min-h-40 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/60 p-2 sm:min-h-52 md:min-h-64">
            {question.schedule ? (
              <table className="w-full text-left text-xs sm:text-sm">
                <caption className="mb-3 text-sm font-bold">Available start times</caption>
                <thead><tr><th scope="col" className="p-1">Place</th>{question.schedule.times.map(time => <th key={time} scope="col" className="p-1">{time}</th>)}</tr></thead>
                <tbody>{question.schedule.rows.map(row => <tr key={String(row[0])} className="border-t border-violet-100"><th scope="row" className="p-1">{row[0]}</th>{row.slice(1).map((open,index) => <td key={index} className="p-1">{open ? "Open" : "Closed"}</td>)}</tr>)}</tbody>
              </table>
            ) : imageFailed || !question.image ? (
              <p className="max-w-60 p-3 text-center text-base font-semibold leading-relaxed text-slate-700">
                {question.image ? "Picture clue: " : ""}{question.clue}
              </p>
            ) : (
              <Image
                key={question.image}
                src={question.image}
                alt={question.clue}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                width={683}
                height={1024}
                unoptimized
                sizes="(max-width: 639px) 106px, (max-width: 767px) 128px, 160px"
                className="h-auto max-h-64 max-w-full object-contain"
                onError={() => setImageFailed(true)}
              />
            )}
          </div>
          <div className="min-w-0">
            <p id={countId} className="text-sm font-bold text-violet-800">Question {index + 1} of {questions.length}</p>
            <h3 id={questionId} ref={focusTarget} tabIndex={-1} aria-describedby={countId} className="mt-1 text-lg font-bold text-slate-950 sm:text-xl">
              {question.prompt ?? (imageFailed ? "Which sentence matches the clue?" : "Which sentence matches the picture?")}
            </h3>
            <div role="group" aria-labelledby={questionId} className="mt-3 grid gap-2">
              {question.options.map((option, optionIndex) => {
                const picked = selection === option;
                const style = picked
                  ? matched
                    ? "border-teal-700 bg-teal-50 text-teal-950"
                    : "border-amber-700 bg-amber-50 text-amber-950"
                  : matched
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-slate-300 bg-white text-slate-900 hover:border-violet-500 hover:bg-violet-50";
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={picked}
                    aria-disabled={matched}
                    tabIndex={matched ? -1 : undefined}
                    onClick={() => { if (!matched) setSelection(option); }}
                    className={`min-h-12 rounded-xl border px-4 py-2 text-left text-base font-semibold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${style}`}
                  >
                    {!!question.optionImages?.[optionIndex]?.length && <span aria-hidden="true" className="mb-2 flex flex-wrap gap-1">{question.optionImages[optionIndex].map((src, imageIndex) => <Image key={`${src}:${imageIndex}`} src={src} alt="" unoptimized width={80} height={80} className="h-16 w-16 object-contain" />)}</span>}
                    {option}
                  </button>
                );
              })}
            </div>
            <p role="status" aria-atomic="true" className={`mt-3 min-h-6 text-sm font-semibold ${matched ? "text-teal-800" : "text-amber-900"}`}>
              {matched ? question.feedback ?? `That's right! ${question.answer}` : selection ? question.retry ?? "Not quite. Take another look and try again." : ""}
            </p>
            {matched && (
              <button type="button" className={`${actionStyle} mt-2`} onClick={() => goTo(index + 1)}>
                {index + 1 === questions.length ? "Finish sample" : "Next question"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-teal-50 p-5 sm:p-8">
          <h3 ref={focusTarget} tabIndex={-1} className="text-xl font-bold text-teal-950">{quiz.completionTitle}</h3>
          <p className="mt-2 max-w-xl text-slate-700">{quiz.takeaway}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className={actionStyle} onClick={() => goTo(0)}>Play again</button>
            <Link href={lessonHref} className="inline-flex min-h-11 items-center rounded-lg text-sm font-extrabold text-violet-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-700">
              {quiz.lessonLabel}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
