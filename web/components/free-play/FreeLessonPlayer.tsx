"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, CheckCircle2, GraduationCap, Puzzle, Gamepad2, RotateCcw, Volume2, VolumeX, Layers, SpellCheck, ListOrdered } from "lucide-react";
import type { FreeGame } from "@/lib/free-play/catalog";
import { BrandLockup } from "@/components/landing/BrandMark";
import { LessonChromeProvider } from "@/components/lesson/interactions/shared";
import { McQuizProgressProvider } from "@/components/lesson/interactions/McQuizProgressContext";
import { mcQuizScreenSignature } from "@/lib/games-mc-quiz/mc-quiz-feedback";
import { stopSpeaking } from "@/lib/audio/tts";

const loading = () => <p className="p-8 text-center font-bold" role="status">Get ready…</p>;
const Memory = dynamic(() => import("@/components/lesson/interactions/MemoryView").then(m => m.MemoryView), {ssr: false, loading});
const Letters = dynamic(() => import("@/components/lesson/interactions/LetterMixupView").then(m => m.LetterMixupView), {ssr: false, loading});
const Sentences = dynamic(() => import("@/components/lesson/interactions/DragSentenceView").then(m => m.DragSentenceView), {ssr: false, loading});
const Quiz = dynamic(() => import("@/components/lesson/interactions/McQuizView").then(m => m.McQuizView), {ssr: false, loading});

const tones = {sage: "bg-[#e3eee4] text-[#3e6548]", blue: "bg-[#e0edf2] text-[#205b78]", gold: "bg-[#f5ebcf] text-[#715b24]", lavender: "bg-[#ece6f3] text-[#5d4c77]"};
const icons = {sage: Layers, blue: ListOrdered, gold: SpellCheck, lavender: Puzzle};
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#226784]";
const smallButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#c4d3d7] bg-white px-3 py-2 text-sm font-bold text-[#205b78] hover:bg-[#e8f0f4] " + focus;
const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#226784] px-6 py-3 font-extrabold text-white hover:bg-[#174c65] " + focus;

function GameSession({game, muted, onExit}: {game:FreeGame; muted:boolean; onExit:()=>void}) {
  const [index,setIndex] = useState(0);
  const [passed,setPassed] = useState(false);
  const [finished,setFinished] = useState(false);
  const [generation,setGeneration] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const active = game.screens[index];
  useEffect(() => { heading.current?.focus(); }, [index, finished, generation]);
  useEffect(() => () => stopSpeaking(), []);
  const onPass = () => setPassed(true);
  function next() {
    if (!passed || finished) return;
    stopSpeaking();
    if (index === game.screens.length - 1) setFinished(true);
    else { setIndex(index + 1); setPassed(false); }
  }
  function restart() {
    stopSpeaking();
    setIndex(0); setPassed(false); setFinished(false); setGeneration(n => n + 1);
  }
  const props = {muted, passed, onPass, onWrong: () => {}, onNext: next, showBack: false, onBack: () => {}, controlsPlacement: "external" as const};
  const signatures = game.screens.filter(screen => screen.subtype === "mc_quiz").map(mcQuizScreenSignature);
  return <section className="mx-auto w-full max-w-5xl" aria-label={game.title}>
    <div className="mb-3 flex items-center justify-between gap-2">
      <button onClick={onExit} className={smallButton}><ArrowLeft size={17} aria-hidden/> All games</button>
      <button onClick={restart} className={smallButton}><RotateCcw size={17} aria-hidden/> Restart</button>
    </div>
    {finished ? <div className="rounded-3xl border border-[#d6e3dc] bg-white px-5 py-12 text-center shadow-sm">
      <CheckCircle2 className="mx-auto mb-4 size-20 text-[#397454]" aria-hidden/>
      <h1 tabIndex={-1} ref={heading} className="font-serif text-3xl font-bold outline-none sm:text-4xl">Great work!</h1>
      <p className="mx-auto mt-3 max-w-xl text-lg text-[#48606e]">You finished {game.title}. Keep practising or try another game.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button onClick={restart} className={smallButton}><RotateCcw size={19} aria-hidden/> Play again</button>
        <button onClick={onExit} className={primary}>Choose another game <ArrowRight size={19} aria-hidden/></button>
      </div>
    </div> : <>
      <header className="mb-3 rounded-2xl border border-[#d2dfe3] bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 tabIndex={-1} ref={heading} className="font-serif text-2xl font-bold outline-none">{game.title}</h1>
          <span className="text-sm font-bold text-[#205b78]" aria-live="polite">{index + 1} of {game.screens.length}</span>
        </div>
        <progress aria-label="Game progress" value={index + (passed ? 1 : 0)} max={game.screens.length} className="mt-2 h-2 w-full accent-[#226784]" />
      </header>
      <div key={generation + ":" + index} className="relative min-w-0 rounded-2xl border border-[#d2dfe3] bg-white p-2 sm:p-4">
        <LessonChromeProvider controlsPlacement="external">
          <McQuizProgressProvider signatures={signatures}>
            {active.subtype === "memory" && <Memory parsed={active} {...props}/>}
            {active.subtype === "letter_mixup" && <Letters parsed={active} {...props}/>}
            {active.subtype === "drag_sentence" && <Sentences parsed={active} {...props}/>}
            {active.subtype === "mc_quiz" && <Quiz parsed={active} {...props}/>}
          </McQuizProgressProvider>
        </LessonChromeProvider>
        {active.subtype !== "mc_quiz" && <div className="mt-2 flex justify-end border-t border-[#d2dfe3] px-2 pt-3">
          <button type="button" disabled={!passed} onClick={next} className={primary+" disabled:cursor-not-allowed disabled:opacity-50"}>{index===game.screens.length-1?"Finish":"Next"}<ArrowRight size={19} aria-hidden/></button>
        </div>}
      </div>
      <details className="mt-4 rounded-xl border border-[#d6e3dc] bg-[#f0f6ef] p-3 text-sm text-[#375648]">
        <summary className="cursor-pointer font-bold"><GraduationCap className="mr-2 inline size-5" aria-hidden/>For teachers</summary>
        <p className="mt-2">{game.teacherTip}</p>
      </details>
    </>}
  </section>;
}

export function FreeLessonPlayer({games}: {games: readonly FreeGame[]}) {
  const [game,setGame] = useState<FreeGame|null>(null);
  const [muted,setMuted] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  function exit() { stopSpeaking(); setGame(null); }
  useEffect(() => { if(!game) heading.current?.focus(); },[game]);
  return <div className="min-h-dvh bg-[#f7f5f0] text-[#17354a]">
    <header className="border-b border-[#d6e0e1] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8">
        <BrandLockup className="text-lg"/>
        <div className="flex items-center gap-2">
          <button type="button" className={smallButton} aria-pressed={!muted} onClick={()=>{ if(!muted) stopSpeaking(); setMuted(value=>!value); }}>
            {muted ? <VolumeX size={19} aria-hidden/> : <Volume2 size={19} aria-hidden/>}
            <span>{muted ? "Sound off" : "Sound on"}</span>
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Separate the child-only document from adult marketing analytics. */}
          <a href="/resources" className={smallButton}>Resources</a>
        </div>
      </div>
    </header>
    <main className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-8 sm:py-9">
      {game ? <GameSession key={game.id} game={game} muted={muted} onExit={exit}/> : <>
        <section className="mb-6 overflow-hidden rounded-3xl bg-[#e3eef3] px-5 py-7 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[#205b78]"><Gamepad2 size={22} aria-hidden/> FREE ENGLISH PRACTICE</div>
          <h1 tabIndex={-1} ref={heading} className="mt-3 font-serif text-3xl font-bold leading-tight outline-none sm:text-5xl">Let&apos;s play and learn!</h1>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#385367]">Choose a game and practise English. Play on your own or with your teacher.</p>
          <p className="mt-4 inline-flex rounded-full bg-white px-3 py-1.5 text-sm font-bold text-[#205b78]">Free · No account or email needed</p>
        </section>
        <h2 className="mb-3 font-serif text-2xl font-bold">Pick a game</h2>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
          {games.map(item => {
            const Icon=icons[item.tone];
            return <article key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d8e2e1] bg-white shadow-sm">
              <div className={"flex min-h-22 items-center gap-4 px-4 py-4 "+tones[item.tone]}>
                <Icon className="size-12 shrink-0" aria-hidden/>
                <div><span className="text-xs font-bold uppercase tracking-wide">{item.format}</span><h3 className="mt-1 font-serif text-2xl font-bold">{item.title}</h3></div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="leading-relaxed text-[#385367]">{item.description}</p>
                <p className="mb-4 mt-3 text-sm font-bold text-[#526876]">{item.level} · {item.topic} · {item.minutes}</p>
                <button onClick={()=>setGame(item)} className={primary+" mt-auto"} aria-label={`Play ${item.title}`}>Play <ArrowRight size={18} aria-hidden/></button>
              </div>
            </article>;
          })}
        </div>
        <aside className="mt-6 rounded-2xl border border-[#d8e2e1] bg-white p-4">
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><GraduationCap size={24} aria-hidden/> Teaching with these games?</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#385367]">Share the screen in an online lesson, play together on a tablet, or let learners practise on their own.</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Separate the child-only document from adult marketing analytics. */}
          <a href="/resources" className="mt-2 inline-flex min-h-11 items-center font-bold text-[#205b78] underline underline-offset-4">Browse lesson plans and printable resources</a>
        </aside>
      </>}
    </main>
    <footer className="mx-auto max-w-6xl px-4 pb-6 text-xs text-[#526876] sm:px-8">WeKnow English · Free practice. Game progress stays in this page while you play.</footer>
  </div>;
}
