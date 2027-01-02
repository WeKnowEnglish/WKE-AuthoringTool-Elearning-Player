"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, GraduationCap, Gamepad2, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { FreeGame } from "@/lib/free-play/catalog";
import { FREE_PLAY_PATH, freePlayHref, freePlayPackId } from "@/lib/free-play/path";
import { BrandLockup } from "@/components/landing/BrandMark";
import { LessonChromeProvider } from "@/components/lesson/interactions/shared";
import { McQuizProgressProvider } from "@/components/lesson/interactions/McQuizProgressContext";
import { mcQuizScreenSignature } from "@/lib/games-mc-quiz/mc-quiz-feedback";
import { stopSpeaking } from "@/lib/audio/tts";
import styles from "./free-lesson-notebook.module.css";

// Avoid a click being lost before Next has hydrated server-rendered controls.
const subscribeReady = () => () => {};
const loading = () => <p className={styles.loading} role="status">Get ready…</p>;
const Memory = dynamic(() => import("@/components/lesson/interactions/MemoryView").then(m => m.MemoryView), {ssr: false, loading});
const Letters = dynamic(() => import("@/components/lesson/interactions/LetterMixupView").then(m => m.LetterMixupView), {ssr: false, loading});
const Sentences = dynamic(() => import("@/components/lesson/interactions/DragSentenceView").then(m => m.DragSentenceView), {ssr: false, loading});
const Flashcards = dynamic(() => import("@/components/lesson/interactions/FlashcardsView").then(m => m.FlashcardsView), {ssr: false, loading});
const Sort = dynamic(() => import("@/components/lesson/interactions/SortingGameView").then(m => m.SortingGameView), {ssr: false, loading});
const Quiz = dynamic(() => import("@/components/lesson/interactions/McQuizView").then(m => m.McQuizView), {ssr: false, loading});

// Keep navigation on the same child-only document; browser Back and Forward
// select the same allowlisted pack without restoring any previous answers.
const navigationEvent = "wke:free-play-navigation";
function subscribeNavigation(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(navigationEvent, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(navigationEvent, listener);
  };
}
const readSearch = () => window.location.search;
const emptySearch = () => "";
function navigatePack(id?: string) {
  const href = id ? freePlayHref(id) : FREE_PLAY_PATH;
  if (!href || window.location.pathname + window.location.search === href) return;
  stopSpeaking();
  window.history.pushState(null, "", href);
  window.dispatchEvent(new Event(navigationEvent));
}

function GameSession({game, muted, onExit}: {game:FreeGame; muted:boolean; onExit:()=>void}) {
  const [index,setIndex] = useState(0);
  const [passed,setPassed] = useState(false);
  const [finished,setFinished] = useState(false);
  const [generation,setGeneration] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const advance = useRef<HTMLButtonElement>(null);
  const active = game.screens[index];
  useEffect(() => { heading.current?.focus(); }, [index, finished, generation]);
  useEffect(() => { if (passed && !finished && active.subtype !== "mc_quiz") advance.current?.focus({preventScroll:true}); }, [passed, finished, active.subtype]);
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
  return <section className={styles.notebook} aria-label={game.title}>
    <div className={styles.binding} aria-hidden="true"/>
    <div className={styles.sessionTop}>
      <button onClick={onExit} className={styles.paperButton}><ArrowLeft size={19} aria-hidden/> All games</button>
      <button onClick={restart} className={styles.paperButton}><RotateCcw size={18} aria-hidden/> Restart</button>
    </div>
    {finished ? <div className={styles.complete}>
      <CheckCircle2 className={styles.completeIcon} aria-hidden/>
      <h1 tabIndex={-1} ref={heading} className={styles.finishTitle}>Great work!</h1>
      <p>You finished {game.title}. Keep practising or try another game.</p>
      {game.talk && <section className={styles.talk} aria-label="Say it out loud">
        <h2>Say it out loud</h2>
        <p>{game.talk.prompt}</p>
        {game.talk.image && (
          // eslint-disable-next-line @next/next/no-img-element -- reviewed local map; its description supports nonvisual practice
          <img src={game.talk.image.src} alt={game.talk.image.alt} className={styles.talkImage} width={540} height={280} />
        )}
        {game.talk.examples && <ul>{game.talk.examples.map(example=><li key={example}>{example}</li>)}</ul>}
        <p className={styles.talkNote}>An optional speaking task. You can have a different answer. Nothing is recorded or scored.</p>
      </section>}
      <div className={styles.completeActions}>
        <button onClick={restart} className={styles.paperButton}><RotateCcw size={19} aria-hidden/> Play again</button>
        <button onClick={onExit} className={styles.primary}>Choose another game <ArrowRight size={19} aria-hidden/></button>
      </div>
    </div> : <>
      <header className={styles.sessionHeading}>
        <div className={styles.sessionIdentity}>
          <h1 tabIndex={-1} ref={heading} className={styles.gameTitle}>{game.title}</h1>
          <span className={styles.label}>{game.level} · {game.topic}</span>
        </div>
        <span className={styles.counter} aria-live="polite">{index + 1} of {game.screens.length}</span>
      </header>
      <div className={styles.progressWrap}>
        <progress aria-label="Game progress" value={index + (passed ? 1 : 0)} max={game.screens.length} className={styles.sr}/>
        <ol className={styles.steps} data-many={game.screens.length > 4 || undefined} aria-hidden="true">{game.screens.map((_,i)=><li key={i} data-step={i<index ? "complete" : i===index ? (passed?"complete":"current") : "upcoming"}>{i<index || (i===index&&passed) ? <CheckCircle2 size={22}/> : i+1}</li>)}</ol>
      </div>
      <div key={generation + ":" + index} className={styles.engine} data-free-engine={active.subtype} data-passed={passed}>
        <LessonChromeProvider controlsPlacement="external" appearance="notebook">
          <McQuizProgressProvider signatures={signatures}>
            {active.subtype === "memory" && <Memory parsed={active} {...props}/>}
            {active.subtype === "letter_mixup" && <Letters parsed={active} {...props}/>}
            {active.subtype === "drag_sentence" && <Sentences parsed={active} {...props}/>}
            {active.subtype === "mc_quiz" && <Quiz parsed={active} {...props} notebookPresentation={active.notebook}/>}
            {active.subtype === "flashcards" && !passed && <Flashcards parsed={active} {...props}/>}
            {active.subtype === "sorting_game" && <Sort parsed={active} {...props}/>}
          </McQuizProgressProvider>
        </LessonChromeProvider>
        {active.subtype !== "mc_quiz" && (passed ? <div className={styles.success}>
          <p role="status"><CheckCircle2 size={22} aria-hidden/> {active.subtype === "memory" ? "All pairs matched!" : active.subtype === "flashcards" ? "Deck reviewed!" : "Well done!"}</p>
          <button ref={advance} type="button" onClick={next} className={styles.primary}>{index===game.screens.length-1?"Finish":"Next"}<ArrowRight size={19} aria-hidden/></button>
        </div> : active.subtype === "memory" ? <div className={styles.awaiting}><button type="button" disabled className={styles.primary}>Finish <ArrowRight size={19} aria-hidden/></button></div> : null)}
      </div>
      <details className={styles.teacher}>
        <summary><GraduationCap size={22} aria-hidden/> Teacher tips</summary>
        <p>{game.teacherTip}</p>
      </details>
    </>}
  </section>;
}

export function FreeLessonPlayer({games}: {games: readonly FreeGame[]}) {
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const search = useSyncExternalStore(subscribeNavigation, readSearch, emptySearch);
  const gameId = freePlayPackId(search);
  const game = games.find(item => item.id === gameId) ?? null;
  const unknownGame = ready && !game && new URLSearchParams(search).has("pack");
  const [muted,setMuted] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  function exit() { navigatePack(); }
  useEffect(() => { if(!game) heading.current?.focus(); },[game]);
  return <div className={styles.page}>
    <header className={styles.siteHeader}>
      <div className={styles.siteHeaderInner}>
        <BrandLockup className={styles.brand}/>
        <div className={styles.siteControls}>
          <button type="button" className={styles.headerButton} disabled={!ready} aria-pressed={!muted} onClick={()=>{ if(!muted) stopSpeaking(); setMuted(value=>!value); }}>
            {muted ? <VolumeX size={19} aria-hidden/> : <Volume2 size={19} aria-hidden/>}
            <span>{muted ? "Sound off" : "Sound on"}</span>
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Separate the child-only document from adult marketing analytics. */}
          <a href="/resources" className={styles.headerButton}><BookOpen size={19} aria-hidden/> Resources</a>
        </div>
      </div>
    </header>
    <main className={styles.main}>
      {game ? <GameSession key={game.id} game={game} muted={muted} onExit={exit}/> : <section className={styles.notebook} aria-label="Free English games">
        <div className={styles.binding} aria-hidden="true"/>
        <div className={styles.catalogHeader}>
          <div className={styles.kicker}><Gamepad2 size={20} aria-hidden/> FREE ENGLISH PRACTICE</div>
          <h1 tabIndex={-1} ref={heading} className={styles.catalogTitle}>Let&apos;s play and learn!</h1>
          <p>Choose a game and practise English. Play on your own or with your teacher.</p>
          <span className={styles.label}>Free · No account or email needed</span>
        </div>
        {unknownGame && <p role="status" className={styles.notice}>This game is not available. Choose a game below.</p>}
        <h2 className={styles.catalogSubheading}>Pick a game</h2>
        <div className={styles.catalog}>
          {games.map(item => {
            return <article key={item.id} className={styles.gameCard} data-tone={item.tone}>
              <div className={styles.gameCardHeader}>
                {/* eslint-disable-next-line @next/next/no-img-element -- local, already optimized notebook art; decorative title companion */}
                <img className={styles.gameCover} src={item.coverImage} alt="" width={506} height={506} loading="lazy" decoding="async" data-free-cover/>
                <div><span className={styles.gameFormat}>{item.format}</span><h3>{item.title}</h3></div>
              </div>
              <div className={styles.gameCardBody}>
                <p>{item.description}</p>
                <p className={styles.gameMeta}>{item.level} · {item.topic} · {item.minutes}</p>
                <button disabled={!ready} onClick={()=>navigatePack(item.id)} className={styles.primary} aria-label={`Play ${item.title}`}>Play <ArrowRight size={18} aria-hidden/></button>
              </div>
            </article>;
          })}
        </div>
        <aside className={styles.teacherHome}>
          <h2><GraduationCap size={24} aria-hidden/> Teaching with these games?</h2>
          <p>Share the screen in an online lesson, play together on a tablet, or let learners practise on their own.</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Separate the child-only document from adult marketing analytics. */}
          <a href="/resources" className={styles.resourceLink}>Browse lesson plans and printable resources</a>
        </aside>
      </section>}
    </main>
    <footer className={styles.footer}>WeKnow English · Free practice. Game progress stays in this page while you play.</footer>
  </div>;
}
