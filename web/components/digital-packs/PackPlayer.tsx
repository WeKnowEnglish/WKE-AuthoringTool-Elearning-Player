"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { DigitalPack, PackActivity } from "@/lib/digital-packs/types";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";
import { isPublicDigitalPracticePath } from "@/lib/traffic/conversion";
import { activityItemCount, sameOrder } from "@/lib/digital-packs/types";

const keyBtn = "min-h-11 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm font-bold text-violet-950 hover:bg-violet-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:opacity-50";
const primary = keyBtn + " !border-violet-700 !bg-violet-700 !text-white hover:!bg-violet-800";
const field = "mt-1 min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-slate-950";
const body = "text-sm leading-relaxed text-slate-700";

type Notes = Record<string, string>;
type Entry = { action: string; time: string };

function Listening({ src, transcript }: { src: string; transcript?: string }) {
  return <div className="grid gap-2">
    <audio className="h-12 w-full max-w-[24rem]" controls src={src} preload="none" aria-label="Play listening audio" />
    {transcript ? <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
      <summary className="cursor-pointer font-bold">Show transcript</summary><p className="mt-2">{transcript}</p>
    </details> : null}
  </div>;
}

function Art({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  return <Image src={src} alt={alt} width={328} height={320} unoptimized className={`rounded-lg bg-white object-contain ${className}`} />;
}

export function DigitalPackPlayer({ pack }: { pack: DigitalPack }) {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [partIndex, setPartIndex] = useState(0);
  const [notes, setNotes] = useState<Notes>({});
  const [timeline, setTimeline] = useState<Entry[]>(Array.from({length: 7}, () => ({action: "", time: ""})));
  const [done, setDone] = useState<string[]>([]);
  const lesson = pack.lessons[lessonIndex]!;
  const activity = lesson.activities[partIndex]!;
  const activityKey = `${lesson.id}-${activity.id}`;
  const total = pack.lessons.reduce((n, l) => n + l.activities.length, 0);

  const trackedPlay = useRef(false);
  function markPlay() {
    if (!trackedPlay.current && isPublicDigitalPracticePath(window.location.pathname)) {
      trackedPlay.current = true;
      trackTeacherConversion("activity_play");
    }
  }
  const lessonHeadingId = useId();
  const activityHeadingId = useId();
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    document.getElementById(activityHeadingId)?.focus();
  }, [activityHeadingId, lessonIndex, partIndex]);
  function jump(l: number, a: number) {
    if (l === lessonIndex && a === partIndex) return;
    moveFocus.current = true;
    setLessonIndex(l); setPartIndex(a);
  }
  function finish() { setDone(d => d.includes(activityKey) ? d : [...d, activityKey]); }
  function step(delta: number) {
    const to = partIndex + delta;
    if (to >= 0 && to < lesson.activities.length) jump(lessonIndex, to);
    else if (delta === 1 && lessonIndex + 1 < pack.lessons.length) jump(lessonIndex + 1, 0);
    else if (delta === -1 && lessonIndex > 0) jump(lessonIndex - 1, pack.lessons[lessonIndex - 1]!.activities.length - 1);
  }

  function exportNotes() {
    const labels = pack.lessons.flatMap(l => l.activities).flatMap(a => a.kind === "response" || a.kind === "planner" ? a.fields : []);
    const timeLines = timeline.map(({action,time},i) => action ? `${i+1}. ${pack.cards[action]?.sentence ?? action}${time ? ` Time: ${time}` : ""}` : "").filter(Boolean);
    const plan = timeLines.length ? ["My morning timeline", ...timeLines, ""] : [];
    const text = [pack.title, ...plan, ...labels.flatMap(([id,label]) => notes[id]?.trim() ? [label, notes[id]!.trim(), ""] : [])].join("\n");
    const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
    const link = document.createElement("a"); link.href=url; link.download=pack.id === "morning-routines-v1" ? "my-morning-notes.txt" : `my-${pack.id.replace(/-v\d+$/, "")}-notes.txt`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 text-slate-950" onClickCapture={e => { if (e.target instanceof Element && e.target.closest("button, summary")) markPlay(); }} onPlayCapture={markPlay} onChangeCapture={markPlay}>
      <header className="rounded-3xl border border-violet-200 bg-violet-100 px-5 py-6 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-violet-950">{pack.subtitle} · {pack.cefr} · {pack.level}</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-5xl">{pack.title}</h1>
        <p className="mt-2 text-sm font-medium text-slate-800">{pack.intro || "Learn it, use it, then tell someone about your own morning."}</p>
        <p className="mt-3 text-sm font-bold text-violet-950" aria-live="polite">{done.length} of {total} activities completed</p>
      </header>
      <nav aria-label="Lessons" className="grid grid-cols-3 gap-2">
        {pack.lessons.map((l,i) => <button type="button" key={l.id} aria-current={i === lessonIndex ? "step" : undefined}
          aria-label={`Lesson ${i+1} · ${l.title}`} onClick={() => jump(i,0)} className={`${i === lessonIndex ? primary : keyBtn} min-w-0 text-left`}>
          <span className="block text-xs uppercase tracking-wide">Lesson {i+1}<span className="hidden sm:inline"> · about {l.minutes} min</span></span>
          <span className="mt-1 hidden sm:block">{l.title}</span>
        </button>)}
      </nav>
      <section aria-labelledby={lessonHeadingId} className="rounded-2xl border border-violet-200 bg-violet-50 p-4">
        <h2 id={lessonHeadingId} className="text-lg font-black">{lesson.title}</h2>
        <p className={body}>{lesson.goal}</p>
        <details className="mt-2">
          <summary className="flex min-h-9 cursor-pointer items-center text-sm font-bold text-violet-950 underline underline-offset-2">Jump to an activity</summary>
          <nav aria-label="Activities in this lesson" className="mt-2 flex flex-wrap gap-2">
          {lesson.activities.map((a,i) => <button type="button" key={a.id} className={i === partIndex ? primary : keyBtn}
            aria-current={i === partIndex ? "step" : undefined} onClick={() => jump(lessonIndex,i)}>{i+1}. {a.title}{done.includes(`${lesson.id}-${a.id}`) ? " ✓" : ""}</button>)}
          </nav>
        </details>
      </section>
      <ActivityPanel key={activityKey} headingId={activityHeadingId} pack={pack} activity={activity} notes={notes} timeline={timeline} finished={done.includes(activityKey)}
        onNote={(id,value)=>setNotes(n=>({...n,[id]:value}))}
        onTime={(i,k,value)=>setTimeline(rows=>rows.map((row,j)=>j===i?{...row,[k]:value}:row))}
        onFinish={finish} />
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
        <button className={keyBtn} type="button" disabled={lessonIndex === 0 && partIndex === 0} onClick={() => step(-1)}>Previous activity</button>
        <button className={keyBtn} type="button" disabled={lessonIndex === pack.lessons.length-1 && partIndex === lesson.activities.length-1} onClick={()=>step(1)}>Next activity</button>
        <button className={keyBtn} type="button" onClick={exportNotes}>Download my notes</button>
      </footer>
      <p className={body}>Notes stay on this page until you close or refresh it. Download them before leaving. You can use made-up details if you prefer.</p>
    </div>
  );
}

function ActivityPanel({ headingId, pack, activity, notes, timeline, finished, onNote, onTime, onFinish }: {
  headingId: string; pack: DigitalPack; activity: PackActivity; notes: Notes; timeline: Entry[]; finished: boolean;
  onNote: (id: string, value: string) => void; onTime: (i: number, k: keyof Entry, value: string) => void; onFinish: () => void;
}) {
  const [itemIndex,setItemIndex] = useState(0);
  const [shown,setShown] = useState(false);
  const [selected,setSelected] = useState<string[]>([]);
  const [checked,setChecked] = useState(false);
  const [checks,setChecks] = useState<string[]>([]);
  const count = activityItemCount(activity);
  const item = activity.kind === "quiz" ? activity.items[itemIndex]! : undefined;
  const story = activity.kind === "sequence" ? activity.items[itemIndex]! : undefined;
  const tiles = activity.kind === "tiles" ? activity.items[itemIndex]! : undefined;
  const studyId = activity.kind === "study" ? activity.cards[itemIndex] : undefined;
  const study = studyId ? pack.cards[studyId] : undefined;
  const order = story?.order ?? tiles?.order ?? (item ? [item.correct] : []);
  const right = checked && sameOrder(selected,order);
  const open = activity.kind === "response" || activity.kind === "planner";
  function refresh() { setSelected([]); setChecked(false); setShown(false); }
  function next() { setItemIndex(i=>i+1); refresh(); }
  function choose(value: string) { if(right) return; setSelected(p=>item ? [value] : p.includes(value) ? p : [...p,value]); setChecked(false); }
  const spread = story ? [...story.order.slice(2),...story.order.slice(0,2)] : tiles?.bank ?? [];

  return <section aria-labelledby={headingId} className="space-y-4 rounded-2xl border border-violet-200 bg-white p-4 shadow-sm sm:p-6">
    <div><h2 id={headingId} tabIndex={-1} className="scroll-mt-5 text-xl font-black">{activity.title}</h2><p className={`mt-1 ${body}`}>{activity.instruction}</p></div>
    {activity.support && <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
      <summary className="cursor-pointer font-bold">{activity.support.label}</summary><p className="mt-2">{activity.support.text}</p>
    </details>}
    {count > 1 && <p className="text-sm font-bold text-violet-950">Item {itemIndex+1} of {count}</p>}

    {study && <div className="space-y-3">
      <Art src={study.image} alt={`Picture clue: ${study.alt}`} className="mx-auto h-40 w-full max-w-xs sm:h-56" />
      {shown ? <><p role="status" className="text-lg font-extrabold">{study.sentence}</p><Listening src={study.audio} /></> : <button className={primary} type="button" onClick={()=>setShown(true)}>Reveal the sentence</button>}
      <div className="flex flex-wrap gap-2">
        {itemIndex>0 && <button type="button" className={keyBtn} onClick={()=>{setItemIndex(i=>i-1);refresh();}}>Previous card</button>}
        {itemIndex+1<count ? <button type="button" className={keyBtn} onClick={next}>Next card</button> :
          !finished && <button type="button" className={primary} onClick={onFinish}>Finish the card deck</button>}
      </div>
    </div>}

    {item && <div className="space-y-3">
      {item.audio && <Listening key={item.audio} src={item.audio} transcript={item.transcript} />}
      {item.image && (item.imageLayout === "map"
        ? <figure className="mx-auto max-w-lg space-y-2">
          <Art src={pack.cards[item.image]!.image} alt={pack.cards[item.image]!.alt} className="!h-auto w-full" />
          <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <summary className="cursor-pointer font-bold">Read the picture description</summary><p className="mt-2">{pack.cards[item.image]!.alt}</p>
          </details>
        </figure>
        : <Art src={pack.cards[item.image]!.image} alt={pack.cards[item.image]!.alt} className="mx-auto h-36 w-full max-w-xs" />)}
      <p className="font-extrabold">{item.prompt}</p>
      <div className="grid gap-2" role="group" aria-label="Answer choices">
        {item.options.map(value=><button key={value} type="button" disabled={right} aria-pressed={selected.includes(value)}
          className={`${keyBtn} text-left ${selected.includes(value) ? "!border-violet-700 !bg-violet-100" : ""}`} onClick={()=>choose(value)}>{value}</button>)}
      </div>
    </div>}

    {(story || tiles) && <div className="space-y-3">
      {story ? <Listening key={story.id} src={story.audio} transcript={story.transcript} /> : <p className="font-extrabold">{tiles!.prompt}</p>}
      <div className={story ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "flex flex-wrap gap-2"} role="group" aria-label={story ? "Action pictures" : "Sentence chunks"}>
        {spread.map(value=><button key={value} type="button" className={keyBtn} disabled={selected.includes(value)||right} onClick={()=>choose(value)}>
          {story && <Art src={pack.cards[value]!.image} className="mx-auto h-20 w-full" />}
          {story ? pack.cards[value]!.label : value}
        </button>)}
      </div>
      <div className="rounded-xl bg-slate-100 px-3 py-3 text-sm">
        <strong>Your order</strong>
        <p className="mt-1" aria-live="polite">{selected.length ? selected.map((v,i)=>story ? `${i+1}. ${pack.cards[v]!.label}` : v).join(story ? " · " : " ") : "Nothing selected yet."}</p>
      </div>
      {!right && <button type="button" className={keyBtn} disabled={!selected.length} onClick={()=>{setSelected(x=>x.slice(0,-1));setChecked(false);}}>Undo last</button>}
    </div>}

    {(item || story || tiles) && <div className="space-y-2">
      {!right ? <button type="button" className={primary} disabled={selected.length!==order.length} onClick={() => setChecked(true)}>Check</button> :
        itemIndex+1<count ? <button type="button" className={primary} onClick={next}>Next item</button> :
        !finished && <button type="button" className={primary} onClick={onFinish}>Finish activity</button>}
      <p role="status" className={`min-h-5 text-sm font-bold ${right ? "text-teal-950" : "text-amber-900"}`}>
        {checked ? right ? `Correct. ${item?.feedback ?? (story ? "You put the story in order." : "Read the finished sentence aloud.")}` :
          story ? "Not quite. Listen for the order, then undo and try again." :
          tiles ? "Not quite. Undo a chunk and try again." : "Not quite. Try another answer." : ""}
      </p>
      {right && activity.note && <p className={body}>{activity.note}</p>}
    </div>}

    {activity.kind === "planner" && <div className="space-y-2">
      {timeline.map((entry,i)=><div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,0.6fr)] gap-2">
        <label className="text-sm font-bold">Step {i+1}
          <select className={field} value={entry.action} onChange={e=>onTime(i,"action",e.target.value)}>
            <option value="">Choose an action</option>
            {activity.cards.map(id=><option key={id} value={id} disabled={timeline.some((row,j)=>i!==j && row.action===id)}>{pack.cards[id]!.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Time <span className="sr-only">for step {i+1}</span>
          <input type="time" className={field} value={entry.time} onChange={e=>onTime(i,"time",e.target.value)} />
        </label>
      </div>)}
      <p className={body} aria-live="polite">{timeline.filter(e=>e.action).length} actions · {timeline.filter(e=>e.action&&e.time).length} times</p>
    </div>}

    {open && <>
      <div className="grid gap-3">
        {activity.fields.map(([id,label])=><label key={id} className="text-sm font-bold">{label}
          <textarea className={field} rows={id==="first-version" ? 6 : 2} value={notes[id]??""} maxLength={4500} onChange={e=>onNote(id,e.target.value)} />
        </label>)}
      </div>
      <fieldset className="space-y-2 rounded-xl bg-violet-50 p-3">
        <legend className="px-1 text-sm font-extrabold">Self-check</legend>
        {activity.checks.map(s=><label key={s} className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 size-4 accent-violet-700" checked={checks.includes(s)}
            onChange={e=>setChecks(x=>e.target.checked?[...x,s]:x.filter(c=>c!==s))} />{s}
        </label>)}
      </fieldset>
      {!finished && <button className={primary} type="button" onClick={onFinish}>Mark activity complete</button>}
    </>}
    {finished && <p role="status" className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-extrabold text-teal-950">Activity complete. You can revisit it any time.</p>}
  </section>;
}
