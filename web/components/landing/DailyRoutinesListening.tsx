"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight, RotateCcw, Volume2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";
import { publicPageGroup } from "@/lib/traffic/conversion";
import { ROUTINES_LISTENING, ROUTINES_TEACHER_PATH, STEPS, storyTranscript } from "@/lib/lesson-plans/daily-routines-listening";

const { cards, stories } = ROUTINES_LISTENING;
// Show the same unsolved spread for both speakers. The story, not the layout,
// determines which action is second or last.
const spread = [cards[2]!, cards[0]!, cards[1]!];
const button = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:opacity-50";
const primary = button + " bg-violet-700 text-white hover:bg-violet-800";
const quiet = button + " border border-violet-200 bg-white text-violet-950 hover:bg-violet-50";

export function DailyRoutinesListening() {
  const interacted = useRef(false);
  function markInteraction() {
    if (!interacted.current && publicPageGroup(window.location.pathname)) {
      interacted.current = true;
      trackTeacherConversion("activity_preview");
      trackTeacherConversion("activity_play");
    }
  }
  const titleId = useId();
  const orderId = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const storyHeading = useRef<HTMLHeadingElement>(null);
  const [round, setRound] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<"try" | "right" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const story = stories[round]!;
  const finished = result === "right" && round === stories.length - 1;

  function choose(id: string) {
    setSelected((current) => current.includes(id) || current.length >= cards.length ? current : [...current, id]);
    setResult(null);
  }

  async function play() {
    const clip = audio.current;
    if (!clip) return;
    if (!clip.paused) {
      clip.pause();
      return;
    }
    try {
      setAudioError(false);
      if (clip.ended) clip.currentTime = 0;
      await clip.play();
    } catch {
      if (audio.current === clip) setAudioError(true);
    }
  }

  function openStory(index: number) {
    audio.current?.pause();
    setRound(index);
    setSelected([]);
    setResult(null);
    setPlaying(false);
    setPlayed(false);
    setAudioError(false);
    storyHeading.current?.focus();
  }

  function check() {
    if (selected.length !== story.order.length) return;
    setResult(selected.every((id, i) => id === story.order[i]) ? "right" : "try");
  }

  return (
    <section id="daily-routines-listening" aria-labelledby={titleId} onClickCapture={e => { if (e.target instanceof Element && e.target.closest("button, summary")) markInteraction(); }} className="scroll-mt-4 overflow-hidden rounded-2xl border border-violet-200 bg-white text-slate-950 shadow-sm">
      <div className="border-b border-violet-100 bg-violet-50 px-4 py-4 sm:px-6">
        <p className="!mt-0 !text-xs !font-bold uppercase tracking-widest !text-violet-800">A1 listening practice · 3–5 min</p>
        <h2 id={titleId} className="!mt-1 text-2xl font-extrabold tracking-tight">Listen to two mornings</h2>
        <p className="!mt-2 !text-sm !font-medium !text-slate-700">Listen, then tap the three pictures in the order you hear them. No sign-in or saved answers.</p>
      </div>
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 ref={storyHeading} tabIndex={-1} className="!mt-0 text-lg font-bold">Story {round + 1} of {stories.length}: {story.name}’s morning</h3>
          <button type="button" className={primary} onClick={() => void play()}>
            <Volume2 size={18} aria-hidden="true" /> {playing ? "Pause story" : played ? "Play / resume story" : "Listen to the story"}
          </button>
          <audio
            key={story.id}
            ref={audio}
            src={story.audio}
            preload="none"
            onPlay={() => { setPlaying(true); setPlayed(true); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => { setPlaying(false); setAudioError(true); }}
          />
        </div>
        {audioError && <p role="alert" className="text-sm font-semibold text-amber-900">The audio couldn’t play. Open the transcript and ask someone to read it aloud, or follow it on screen.</p>}
        <details key={`transcript-${story.id}`} className="rounded-lg bg-slate-50 px-3 py-1 text-sm text-slate-800">
          <summary className="flex min-h-11 cursor-pointer select-none items-center font-bold underline underline-offset-2">Read the transcript (optional)</summary>
          <p className="!mt-0 mb-3 !text-sm">{storyTranscript(story)}</p>
        </details>
        <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Pictures to order" role="group">
          {spread.map((card) => {
            const index = selected.indexOf(card.id);
            return (
              <button type="button" key={card.id} disabled={index >= 0 || result === "right"} onClick={() => choose(card.id)}
                className={`relative min-w-0 rounded-xl border px-1 pb-2 pt-1 text-xs font-bold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700 sm:px-3 sm:text-sm ${index >= 0 ? "border-teal-600 bg-teal-50 text-teal-950" : "border-violet-200 bg-white text-slate-950 hover:bg-violet-50"}`}>
                <Image src={card.image} alt="" width={683} height={1024} unoptimized className="mx-auto h-20 w-full rounded-lg object-contain sm:h-28" />
                <span className="block min-h-8 content-center">{card.label}</span>
                {index >= 0 && <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-teal-800 text-xs text-white" aria-label={`Step ${index + 1}`}>{index + 1}</span>}
              </button>
            );
          })}
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p id={orderId} className="!mt-0 !text-sm !font-extrabold">Your order</p>
          <ol aria-labelledby={orderId} className="!mt-1 grid !list-none !space-y-0 gap-1 !pl-0 !text-sm sm:grid-cols-3 sm:gap-3">
            {STEPS.map((word, i) => (
              <li key={word} className="min-w-0 rounded-lg bg-white px-2 py-2">
                <span className="font-bold text-violet-900">{word}: </span>
                {cards.find((card) => card.id === selected[i])?.label ?? "—"}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {result !== "right" ? <>
            <button className={primary} type="button" disabled={selected.length !== cards.length} onClick={check}>Check my order</button>
            <button className={quiet} type="button" disabled={!selected.length} onClick={() => { setSelected((order) => order.slice(0, -1)); setResult(null); }}>Undo last</button>
            <button className={quiet} type="button" disabled={!selected.length} onClick={() => { setSelected([]); setResult(null); }}><RotateCcw size={16} aria-hidden="true" /> Reset order</button>
          </> : finished ?
            <button className={quiet} type="button" onClick={() => openStory(0)}><RotateCcw size={16} aria-hidden="true" /> Play again</button> :
            <button className={primary} type="button" onClick={() => openStory(round + 1)}>Next story <ChevronRight size={17} aria-hidden="true" /></button>}
        </div>
        <p role="status" aria-atomic="true" className={`!mt-0 min-h-5 !text-sm font-semibold ${result === "try" ? "text-amber-900" : "text-teal-900"}`}>
          {finished ? "Both stories complete! Tell a partner about your morning. Use First, Then and Finally." :
            result === "right" ? "That’s the right order." :
            result === "try" ? "Not quite. Listen again for First, Then and Finally. Reset the order when you’re ready." : ""}
        </p>
      </div>
      <aside className="border-t border-violet-100 bg-violet-50 px-4 py-4 text-sm text-slate-800 sm:px-6">
        <p className="!mt-0 !text-sm"><strong>For teachers:</strong> Open the six-question listening version, save it to My activities, then choose a class to assign it to.</p>
        <Link href={ROUTINES_TEACHER_PATH} prefetch={false} className={`${quiet} mt-3 !no-underline`}>Open the class version <ChevronRight size={17} aria-hidden="true" /></Link>
      </aside>
    </section>
  );
}
