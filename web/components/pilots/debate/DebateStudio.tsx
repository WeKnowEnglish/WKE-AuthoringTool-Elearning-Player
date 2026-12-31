"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, Headphones, MessageCircle, Mic, Pencil, Users, Volume2 } from "lucide-react";
import { LESSONS, draftKey, parseDraft, objectiveFeedback, opposite, type DebateDraft, type DebateLesson, type LessonId, type Side } from "@/lib/debate/pilot";
import { BrandLockup } from "@/components/landing/BrandMark";
import styles from "./debate.module.css";

const noSubscribe = () => () => {};
const getClient = () => true;
const getServer = () => false;
const EVENT = "wke-debate-pilot-change";
const memory = new Map<string, string>();
const ephemeral = new Set<string>();
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(EVENT, callback); };
}
function read(key: string) {
  if (ephemeral.has(key)) return memory.get(key) ?? null;
  try { return localStorage.getItem(key); } catch { return memory.get(key) ?? null; }
}
function clearDraft(key: string) {
  memory.delete(key);
  try { localStorage.removeItem(key); ephemeral.delete(key); } catch { ephemeral.add(key); }
  window.dispatchEvent(new Event(EVENT));
  return !ephemeral.has(key);
}
function save(key: string, draft: DebateDraft) {
  const raw = JSON.stringify(draft);
  memory.set(key, raw);
  try { localStorage.setItem(key, raw); ephemeral.delete(key); } catch { ephemeral.add(key); }
  window.dispatchEvent(new Event(EVENT));
  return !ephemeral.has(key);
}
const verbs = ["Look", "Think", "Share", "Listen", "Respond", "Share"];
function Art({ lesson, side }: { lesson: DebateLesson; side: Side }) {
  const primary = lesson.id === "PB01";
  return <svg viewBox="0 0 220 118" className={styles.art} role="img" aria-label={primary ? "Illustration of six books in a library basket" : side === "A" ? "School clock before lessons" : "School clock after lessons"}>
    <rect x="0" y="0" width="220" height="118" rx="16" fill={side === "A" ? "#edf0fa" : "#edf4ed"} />
    {primary ? <>
      <path d="M30 92 Q110 111 190 92" stroke="#d8ded6" strokeWidth="7" fill="none"/>
      {[0,1,2,3,4,5].map((i) => <g key={i} transform={`translate(${42+i*23} ${22 + (i%3)*4}) rotate(${(i%2?2:-2)} 10 35)`}>
        <rect width="20" height="63" rx="3" fill={["#647d9f","#d2a66d","#809f8a","#9590af","#b77d71","#779bac"][i]}/>
        <rect x="3" y="4" width="14" height="48" rx="2" fill="#fff" opacity=".23"/>
        {side==="A" ? <path d="M6 14 Q10 8 14 14 Q14 22 10 24 Q6 22 6 14" fill="#f8e6b2"/> : <g fill="#f8e6b2"><circle cx="10" cy="21" r="4"/><circle cx="5" cy="15" r="2.5"/><circle cx="10" cy="12" r="2.5"/><circle cx="15" cy="15" r="2.5"/></g>}
      </g>)}
      <path d="M31 77H189L176 104H44Z" fill="#bba07c" stroke="#9b825e" strokeWidth="2"/>
      {[0,1,2].map(i=><path key={i} d={`M${37+i*3} ${83+i*7}H${183-i*3}`} stroke="#ead4a7" strokeWidth="2"/>)}
    </> : <>
      <path d="M25 98H192" stroke="#cfddd6" strokeWidth="5" strokeLinecap="round"/>
      <rect x="42" y="22" width="78" height="75" rx="9" fill="#fff" stroke="#9eb2b8" strokeWidth="2"/>
      <path d="M42 39H120" stroke="#779baf" strokeWidth="12"/>
      {[0,1,2,3].map(i=><path key={i} d={`M55 ${53+i*10}H106`} stroke={i===(side==="A"?0:3)?"#739f8a":"#d6e2e6"} strokeWidth="6" strokeLinecap="round"/>)}
      <circle cx="152" cy="61" r="32" fill="#fffdf5" stroke="#78969a" strokeWidth="3"/>
      <circle cx="152" cy="61" r="3" fill="#456375"/>
      <path d={side==="A"?"M152 61V77M152 61V44":"M152 61L164 70M152 61V44"} stroke="#456375" strokeWidth="3" strokeLinecap="round"/>
      <circle cx={side==="A"?188:131} cy="18" r="8" fill="#e8c575"/>
    </>}
  </svg>;
}
function TextField({ label, value, onChange, placeholder }: {label:string;value:string;onChange:(v:string)=>void;placeholder?:string}) {
  return <label className={styles.field}>{label}<textarea value={value} onChange={e=>onChange(e.target.value)} maxLength={600} rows={3} placeholder={placeholder}/></label>;
}
function ChoiceCards({ lesson, value, change }: {lesson: DebateLesson; value: Side|null; change: (s:Side)=>void}) {
  return <fieldset className={styles.cards}><legend className={styles.sr}>Choose either option</legend>{(["A","B"] as const).map(s=><label key={s} className={styles.option} data-chosen={value===s}><Art lesson={lesson} side={s}/><span className={styles.optionTitle}><input type="radio" name="position" checked={value===s} onChange={()=>change(s)}/>{lesson.choices[s].title}</span><span>{lesson.choices[s].detail}</span></label>)}</fieldset>;
}

export function DebateStudio() {
  const ready = useSyncExternalStore(noSubscribe,getClient,getServer);
  const [selected,setSelected] = useState<LessonId|null>(null);
  const primary = useSyncExternalStore(subscribe,()=>read(draftKey("PB01")),()=>null);
  const secondary = useSyncExternalStore(subscribe,()=>read(draftKey("SB01")),()=>null);
  if (selected) return <LessonPlayer key={selected} lesson={LESSONS[selected]} leave={()=>setSelected(null)}/>;
  return <main className={styles.shell}>
    <header className={styles.top}><span className={styles.brand}><BrandLockup /></span><span>Debate Studio · Pilot</span></header>
    <section className={styles.hero}><div className={styles.kicker}>LOOK · THINK · SHARE · LISTEN · RESPOND</div><h1>Every idea starts with a question.</h1><p>Explore two dilemmas, explain your thinking and listen to a different point of view. There is no winning side.</p></section>
    <section className={styles.catalog} aria-label="Available lessons">{Object.values(LESSONS).map(l=>{
      const raw = l.id==="PB01" ? primary : secondary;
      const draft= parseDraft(raw,l);
      return <article className={styles.lessonTile} key={l.id}><div className={styles.tileArt}><Art lesson={l} side="A"/><Art lesson={l} side="B"/></div><div className={styles.kicker}>{l.level}</div><h2>{l.title}</h2><p>{l.question}</p><div className={styles.meta}><BookOpen size={17}/> 6 steps <span>·</span><Clock size={17}/> 50 min teacher guide</div><button className={styles.action} disabled={!ready} onClick={()=>setSelected(l.id)}>{draft.done ? "Review lesson" : raw ? "Resume lesson" : "Start lesson"}<ArrowRight size={18}/></button></article>
    })}</section>
    <p className={styles.privacy}>Practice alone or with your teacher. Drafts stay in this browser only, not in a WKE account. Do not enter your name, contact details or information about real classmates. No microphone recording, uploads, chat or automatic grading of opinions. Clear your practice before leaving a shared device.</p>
  </main>;
}

function LessonPlayer({lesson,leave}:{lesson: DebateLesson;leave:()=>void}) {
  const key=draftKey(lesson.id);
  const raw=useSyncExternalStore(subscribe,()=>read(key),()=>null);
  const d=parseDraft(raw,lesson);
  const [storage,setStorage]=useState(true);
  const [audioMessage,setAudioMessage]=useState("");
  const titleRef=useRef<HTMLHeadingElement>(null);
  const patch=(change:Partial<DebateDraft>)=>setStorage(save(key,{...parseDraft(read(key),lesson),...change}));
  const step=d.step;
  const other=opposite(d.initial);
  const feedback=objectiveFeedback(lesson,d.limit);
  const teacher=d.mode==="teacher";
  useEffect(()=>()=>{if(typeof window!=="undefined") window.speechSynthesis?.cancel();},[]);
  function move(next:number) {
    window.speechSynthesis?.cancel();
    setAudioMessage("");
    patch({step:next,done:false});
    window.requestAnimationFrame(()=>{titleRef.current?.focus();titleRef.current?.scrollIntoView({block:"start"});});
  }
  function readAloud(text:string) {
    const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith("en"));
    if (!voice) {setAudioMessage("An on-device English voice is not available. You can read the text instead.");return;}
    try {const utterance=new SpeechSynthesisUtterance(text);utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.85;window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);setAudioMessage("Reading with an on-device voice.");} catch {setAudioMessage("Read-aloud is unavailable. Please read the text.");}
  }
  const canNext= (teacher && step<5) || (step===0 ? feedback?.correct===true : step===1 ? d.initial!==null&&(lesson.roles.length===0||d.role!==null) : step===2 ? d.reason.trim().length>0&&d.example.trim().length>0 : step===3 ? d.paraphrase.trim().length>0 : step===4 ? d.question.trim().length>0 : d.final!==null&&(teacher||(d.verdict.trim().length>0&&d.heard.trim().length>0&&(lesson.id==="PB01"||d.missing.trim().length>0))));
  return <main className={styles.shell}>
    <header className={styles.top}><button className={styles.ghost} onClick={leave}><ArrowLeft size={18}/> Lessons</button><span>{lesson.id} · Debate Studio</span></header>
    <div className={styles.player}>
      <aside className={styles.sidebar}>
        <div className={styles.kicker}>{lesson.level}</div><h1>{lesson.title}</h1>
        <p className={styles.subtle}>{lesson.question}</p>
        <div className={styles.mode}><button aria-pressed={!teacher} onClick={()=>patch({mode:"solo"})}>Solo practice</button><button aria-pressed={teacher} onClick={()=>patch({mode:"teacher"})}><Users size={15}/> With teacher</button></div>
        <p className={styles.modeNote}>{teacher?"Your teacher leads the real discussion. No live connection or partner chat is built into this pilot.":"Work with fictional examples. No real partner is connected."}</p>
        <nav aria-label="Lesson activities" className={styles.steps}>{lesson.steps.map((name,i)=><button key={name} aria-label={`${i+1}. ${name}`} aria-current={step===i?"step":undefined} disabled={!teacher&&i>step} onClick={()=>move(i)}><span aria-hidden="true">{i+1}</span>{name}</button>)}</nav>
        <p className={styles.storageNote}>No uploads. {storage?"Draft saved only in this browser.":"Browser storage unavailable. Keep this tab open; clear site data before leaving a shared device."}</p><div className={styles.utilities}><details><summary>Learning goals</summary><ul>{lesson.outcomes.map(o=><li key={o}>{o}</li>)}</ul></details><button className={styles.ghost} onClick={()=>{if(window.confirm("Clear all practice for this lesson on this device?")){setStorage(clearDraft(key));setAudioMessage("");}}}>Clear practice</button></div>
      </aside>
      <section className={styles.stage}>
        {d.done ? <div className={styles.finish}><CheckCircle2 size={52}/><h2>{teacher?"Practice ended":"Thinking complete!"}</h2><p>Your decision may stay the same or change. What matters is how you explain it and listen to others.</p><div className={styles.summary}><div><strong>First choice</strong><p>{d.initial ? lesson.choices[d.initial].title:"Not recorded"}</p></div><div><strong>Final choice</strong><p>{d.final ? lesson.choices[d.final].title:"Not recorded"}</p></div></div><h3>Next time, try…</h3><p>{lesson.transfer}</p><details><summary>Reflect on your learning</summary><ul>{lesson.rubric.map(r=><li key={r}>{r}: independently / with help / not yet</li>)}</ul><p>No debate winner or automated opinion score.</p></details><button className={styles.action} onClick={()=>patch({done:false})}>Review final verdict</button><button className={styles.ghost} onClick={leave}>Back to lessons</button></div> : <>
        <div className={styles.progress}><span>{verbs[step]}</span><span>Step {step+1} of 6</span></div><div className={styles.track} role="progressbar" aria-label="Lesson progress" aria-valuenow={step+1} aria-valuemin={0} aria-valuemax={6}><div style={{width:`${(step+1)/6*100}%`}}/></div>
        <h2 ref={titleRef} tabIndex={-1}>{lesson.steps[step]}</h2>
        {step===0&&<>
          <p className={styles.lead}>{lesson.question}</p><div className={styles.case}><p>{lesson.scenario}</p><button className={styles.ghost} onClick={()=>readAloud(lesson.scenario)}><Volume2 size={18}/> Read aloud</button></div>
          <div className={styles.cards}>{(["A","B"] as const).map(s=><article className={styles.option} key={s}><Art lesson={lesson} side={s}/><strong>{lesson.choices[s].title}</strong><p>{lesson.choices[s].detail}</p></article>)}</div>
          <fieldset className={styles.check}><legend>{lesson.limitQuestion}</legend>{lesson.limits.map((answer,i)=><label key={answer}><input type="radio" name="constraint" checked={d.limit===i} onChange={()=>patch({limit:i})}/>{answer}</label>)}
          {feedback&&<p role="status" className={feedback.correct?styles.good:styles.tryAgain}>{feedback.correct?"Correct! ":"Try again. "}{feedback.explanation}</p>}</fieldset>
        </>}
        {step===1&&<>
          {lesson.roles.length>0?<><p className={styles.lead}>Choose a fictional person. What might matter to them?</p><fieldset className={styles.roles}><legend className={styles.sr}>Choose a fictional role</legend>{lesson.roles.map((r,i)=><label key={r.name} data-chosen={d.role===i}><input type="radio" name="role" checked={d.role===i} onChange={()=>patch({role:i})}/><strong>{r.name}</strong></label>)}</fieldset><div className={styles.case} aria-live="polite">{d.role!==null?<><strong>{lesson.roles[d.role].name}’s perspective</strong><p>{lesson.roles[d.role].detail}</p></>:<p>Select a name to read their perspective. Explore the cards before choosing.</p>}</div><p className={styles.small}>These are fictional examples, not survey data. A person may defend either choice.</p></>:<p className={styles.lead}>Which basket would you choose first? Place your marker on either choice.</p>}
          <ChoiceCards lesson={lesson} value={d.initial} change={s=>patch({initial:s})}/><p className={styles.small}>Both positions are valid. Give your own reason next.</p>
        </>}
        {step===2&&<>
          <p className={styles.lead}>Build your case in your own words.</p>
          {d.initial&&<div className={styles.callout}>I {lesson.id==="PB01"?"choose":"recommend"} <strong>{lesson.choices[d.initial].title}</strong> …</div>}
          {d.initial===null&&<ChoiceCards lesson={lesson} value={d.initial} change={s=>patch({initial:s})}/>}
          <TextField label={lesson.id==="PB01"?"Because…":"One reason is…"} value={d.reason} onChange={reason=>patch({reason})} placeholder="Explain why."/>
          <TextField label="For example…" value={d.example} onChange={example=>patch({example})} placeholder="Give a specific example that fits your reason."/>
          <details><summary>Language support and worked examples</summary><p>{lesson.model.A}</p><p>{lesson.model.B}</p><p>Examples illustrate a possibility, not proof that everyone will benefit.</p></details>
          {d.reason.trim()&&d.example.trim()&&<p className={styles.good}>Your reasoning is ready to rehearse. Check that the example supports your reason.</p>}
        </>}
        {step===3&&<>
          <p className={styles.lead}>{teacher?"Ask a partner to give their real recommendation. Repeat their main point and check you understood.":"Listen to another possible viewpoint, then explain it in your own words."}</p>
          {!teacher&&<div className={styles.case}><div className={styles.kicker}><Headphones size={16}/> Fictional practice viewpoint</div><p>{other?lesson.model[other]:"Choose an initial position on step 2 to hear a contrasting view."}</p>{other&&<button className={styles.ghost} onClick={()=>readAloud(lesson.model[other])}><Volume2 size={18}/> Listen</button>}</div>}
          <TextField label="Your main point is…" value={d.paraphrase} onChange={paraphrase=>patch({paraphrase})} placeholder="Say what the other speaker thinks, without changing their meaning."/>
          <details><summary>Check your paraphrase</summary><p>Did you name their choice and their reason, not just your own? {teacher?"Ask the speaker if this is accurate.": "Compare with the fictional viewpoint above."}</p></details>
        </>}
        {step===4&&<>
          <p className={styles.lead}>{lesson.questionPrompt}</p>
          <TextField label="My question" value={d.question} onChange={question=>patch({question})} placeholder="What would help you understand the other choice?"/>
          <div className={styles.wordBank}>{lesson.questionOptions.map(q=><button key={q} onClick={()=>patch({question:q})}>{q}</button>)}</div>
          {!teacher&&<details><summary>Hear or read model answers</summary>{lesson.modelAnswers.map((answer,i)=><div className={styles.answer} key={answer}><strong>{lesson.questionOptions[i]}</strong><p>{answer}</p><button className={styles.ghost} onClick={()=>readAloud(answer)}><Volume2 size={16}/> Read aloud</button></div>)}</details>}
          {teacher&&<p className={styles.callout}>Ask your partner or teacher and listen to the answer. Say one thing you learned.</p>}
        </>}
        {step===5&&<>
          <p className={styles.lead}>Make your final decision. You can keep your first choice or change your mind.</p>
          {d.initial&&<p className={styles.callout}>Your first choice: <strong>{lesson.choices[d.initial].title}</strong></p>}
          <ChoiceCards lesson={lesson} value={d.final} change={s=>patch({final:s})}/>
          <TextField label={lesson.id==="PB01"?"I choose… because…":"My position, reason and example"} value={d.verdict} onChange={verdict=>patch({verdict})}/>
          <TextField label={teacher?"One real idea I heard":"One idea from the fictional speaker"} value={d.heard} onChange={heard=>patch({heard})}/>
          {lesson.id==="SB01"&&<TextField label="One missing fact that would help us decide" value={d.missing} onChange={missing=>patch({missing})}/>}
          <div className={styles.callout}><Mic size={18}/> Rehearse your verdict aloud to yourself or with your teacher. Type a short note above to keep your practice. There is no audio recording or upload.</div>
          <details><summary>Self-check before finishing</summary><ul>{lesson.rubric.map(r=><li key={r}>{r}</li>)}</ul><p>{teacher?"Teacher: mark each independent, prompted or not yet.":"Think about which you did independently and which need practice."} Your opinion is not scored. A teacher-led finish can include work completed orally.</p></details>
        </>}
        {audioMessage&&<p role="status" className={styles.small}>{audioMessage}</p>}
        <details className={styles.language}><summary><Pencil size={16}/> Word bank</summary><div className={styles.wordBank}>{lesson.words.map(w=><span key={w}>{w}</span>)}</div></details>
        {teacher&&<div className={styles.teacher}><strong><MessageCircle size={18}/> Teacher cue</strong><p>{lesson.teacherPrompts[step]}</p><p className={styles.small}>You may jump to any activity. Spoken work is facilitated and assessed by the teacher, not captured by the app.</p></div>}
        <footer className={styles.footer}><button className={styles.ghost} onClick={()=>move(step-1)} disabled={step===0}><ArrowLeft size={18}/> Back</button><button className={styles.action} disabled={!canNext} onClick={()=>{if(step===5){if(d.final===null){setAudioMessage("Choose a final position first.");return;}patch({done:true});}else move(step+1);}}>{step===5?"Finish practice":"Continue"}<ArrowRight size={18}/></button></footer>
        {!canNext&&<p className={styles.small}>Complete this activity to continue, or ask your teacher for help.</p>}
        </>}
      </section>
    </div>
    <p className={styles.privacy}>Use fictional details only. Do not enter names or personal information. Local practice is not synced to a teacher or WKE account.</p>
  </main>;
}
