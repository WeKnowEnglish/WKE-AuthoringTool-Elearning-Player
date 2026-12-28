"use client";
import { vocabularyFingerprint } from "@/lib/activity-builder/vocabulary-list/fingerprint";

import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, List, ListChecks, SpellCheck2 } from "lucide-react";
import styles from "../CreateWorkflow.module.css";
import { useBetaVocabularyEditorSession } from "./BetaVocabularyEditorSession";
import { useEffect, useRef, useState } from "react";
import { createBlankVocabularyListDocument, createBakeryVocabularyListDocument, type VocabularyListDocument } from "@/lib/activity-builder/vocabulary-list";
import { getStudioVocabularyList, saveVocabularyListToStudio, listActivitiesGeneratedFromVocabList, type LinkedVocabActivity, type VocabCompileFormat } from "@/lib/activity-library";
import { betaVocabularyIssues, vocabularyContentKey, readBetaDraft, writeBetaDraft, listBetaDrafts, betaDraftPrefix, type BetaDraft } from "@/lib/teacher-access/beta-vocabulary-flow";
import { buildBetaVocabularyPractice } from "@/lib/teacher-access/beta-vocabulary-practice";
import { BetaActivityPreview } from "./BetaActivityPreview";
import { useVocabularyDraftLocation } from "./useVocabularyDraftLocation";
import { AssignStudioActivityHomeworkOverlay } from "@/components/teacher/AssignStudioActivityHomeworkOverlay";

const stages=["Prepare","Build","Try","Use"] as const;
const names: Record<string,string>={flashcards:"Study cards",multiple_choice:"Meaning questions",letter_mixup:"Spelling practice"};
const descriptions: Record<string,string> = {
 flashcards: "Review the words with cards and clear meanings.",
 multiple_choice: "Read a meaning and choose the correct word.",
 letter_mixup: "Put the letters in order to spell a word.",
};
const practiceIcons = { flashcards: BookOpen, multiple_choice: ListChecks, letter_mixup: SpellCheck2 };
function PracticeExample({format}: {format:string}) {
 // An example only. Try shows the actual generated, revision-matched activity.
 if(format==="flashcards") return <div className={styles.practiceExample} aria-hidden="true"><div className={styles.sampleFlash}><span>apple</span><small>A fruit that can be red or green.</small></div><span className={styles.sampleHint}>Example study card</span></div>;
 if(format==="multiple_choice") return <div className={styles.practiceExample} aria-hidden="true"><strong>A fruit that can be red or green.</strong><span className={styles.sampleAnswer}><CheckCircle2 size={16}/> apple</span><span className={styles.sampleOption}>○ carrot</span><span className={styles.sampleOption}>○ orange</span></div>;
 return <div className={styles.practiceExample} aria-hidden="true"><strong>Put the letters in order</strong><div className={styles.letterTiles}>{["P","A","L","P","E"].map((letter,i)=><span key={i}>{letter}</span>)}</div><span className={styles.sampleHint}>Example spelling practice</span></div>;
}
const field=styles.field;
type Props={ownerId:string;activityId?:string;draftId?:string;initialStage?:string;initialVariant?:string;guidedEntry?:boolean;classes:readonly {id:string;title:string}[];classLoadError?:boolean};
export function BetaVocabularyWorkspace({ownerId,activityId,draftId,initialStage,initialVariant,guidedEntry=false,classes,classLoadError=false}:Props){
 const editorSession=useBetaVocabularyEditorSession();
 const [doc,setDoc]=useState<VocabularyListDocument>(()=>createBlankVocabularyListDocument());
 const [sourceId,setSourceId]=useState<string|null>(null),[cacheId,setCacheId]=useState('');
 const [savedRevision,setSavedRevision]=useState<string|null>(null);
 const [formats,setFormats]=useState<VocabCompileFormat[]>(['flashcards','multiple_choice']);
 const [savedKey,setSavedKey]=useState<string|null>(null),[builtKey,setBuiltKey]=useState<string|null>(null);
 const [variants,setVariants]=useState<LinkedVocabActivity[]>([]),[previewId,setPreviewId]=useState<string|null>(null),[reviewed,setReviewed]=useState<string[]>([]);
 const [currentIds,setCurrentIds]=useState<string[]>([]),[expectedFingerprint,setExpectedFingerprint]=useState('');
 const [stage,setStage]=useState(0),[booted,setBooted]=useState(false),[loadError,setLoadError]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[localSaved,setLocalSaved]=useState(false),[replacement,setReplacement]=useState(false);
 const [recovery,setRecovery]=useState<BetaDraft|null>(null),[choice,setChoice]=useState(''),[assigning,setAssigning]=useState(false);
 const working=useRef(false),docRef=useRef(doc);docRef.current=doc;
 const key=vocabularyContentKey(doc),accountSaved=savedKey===key&&!!sourceId,practiceCurrent=accountSaved&&builtKey===key&&!!previewId&&currentIds.includes(previewId);
 useVocabularyDraftLocation(sourceId,booted);
 useEffect(()=>{
  let active=true;
  void(async()=>{try{
   let id=draftId||activityId||editorSession?.initialDraftId||crypto.randomUUID();
   let pending=readBetaDraft(ownerId,id,window.localStorage);
   if(activityId&&pending?.sourceId!==activityId)pending=null;
   if(activityId&&!pending){const found=listBetaDrafts(ownerId,window.localStorage).find(d=>d.draft.sourceId===activityId);pending=found?.draft??null;if(found)id=found.key;}
   setCacheId(id);
   const target=activityId||pending?.sourceId;
   if(target){const loaded=await getStudioVocabularyList(target);if(!active)return;setDoc(loaded.document);setSourceId(loaded.id);setSavedRevision(loaded.revision??null);setSavedKey(vocabularyContentKey(loaded.document));
    const linked=await listActivitiesGeneratedFromVocabList(loaded.id);if(!active)return;setVariants(linked);const fingerprint=await vocabularyFingerprint(loaded.document);if(!active)return;const current=linked.filter(v=>v.recipe?.sourceFingerprint===fingerprint);setCurrentIds(current.map(v=>v.id));setExpectedFingerprint(fingerprint);if(current.length)setBuiltKey(vocabularyContentKey(loaded.document));setPreviewId(linked.some(v=>v.id===initialVariant)?initialVariant!:current[0]?.id??linked[0]?.id??null);const savedFormats=[...new Set(linked.map(v=>v.format))].filter(f=>["flashcards","multiple_choice","letter_mixup"].includes(f));if(savedFormats.length)setFormats(savedFormats);
    if(pending&&vocabularyContentKey(pending.document)!==vocabularyContentKey(loaded.document))setRecovery(pending);
   }else if(pending){if(!active)return;setDoc(pending.document);setFormats(pending.formats);}
   else {const next=createBlankVocabularyListDocument();next.id=id;next.name='';if(!active)return;setDoc(next);}
   if(!active)return;setStage(initialStage==='use'?3:initialStage==='try'?2:0);setBooted(true);
   const url=new URL(window.location.href);url.searchParams.set('draft',id);window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
  }catch{if(active)setLoadError('This activity could not be opened. Your saved work has not been replaced.');}})();
  return()=>{active=false;};
 },[ownerId,activityId,draftId,initialStage,initialVariant]);
 useEffect(()=>{if(!booted||recovery||!cacheId)return;
  if(accountSaved){try{window.localStorage.removeItem(betaDraftPrefix(ownerId)+encodeURIComponent(cacheId));setLocalSaved(true);}catch{setLocalSaved(false);}return;}
  setLocalSaved(writeBetaDraft(ownerId,cacheId,{version:1,document:doc,sourceId,savedKey,formats,updatedAt:new Date().toISOString()},window.localStorage));
 },[booted,recovery,cacheId,ownerId,doc,sourceId,savedKey,formats,accountSaved]);
 useEffect(()=>{if(!booted||(!busy&&(accountSaved||localSaved)))return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[booted,accountSaved,localSaved,busy]);
 function edit(next:VocabularyListDocument){if(working.current)return;setDoc(next);setPreviewId(null);setReviewed([]);setReplacement(false);setError('');}
 async function save(){
  const result=await saveVocabularyListToStudio({activityId:sourceId,document:docRef.current,...(sourceId?{expectedRevision:savedRevision}:{}),...(!sourceId?{creationKey:`beta-vocabulary:${docRef.current.id}`}:{})});
  if(!result.revision)throw new Error("The save version could not be confirmed. Keep your draft open.");
  if(editorSession&&!await editorSession.ensureActivity(result.id))throw new Error("This activity is already open in another tab.");
  setSavedRevision(result.revision);setSourceId(result.id);setDoc(result.document);setSavedKey(vocabularyContentKey(result.document));return result;
 }
 async function saveOnly(){if(working.current)return;if(!docRef.current.name.trim()||!docRef.current.entries.some(entry=>entry.word.trim())){setError('Add an activity name and at least one word before saving to your account. Incomplete work stays on this device where browser storage works.');return;}working.current=true;setBusy(true);setError('');try{await save();}catch(cause){setError(cause instanceof Error && /^(A different saved version already exists|This activity changed in another tab)/.test(cause.message) ? cause.message : 'Your account save could not be confirmed. Keep this page open; check My activities before creating another copy. Your device draft remains available where browser storage works.');}finally{working.current=false;setBusy(false);}}
 async function build(){if(working.current||recovery)return;const problems=betaVocabularyIssues(doc,formats);if(problems.length){setError(problems.join(' '));return;}
  let builtSource=sourceId;working.current=true;setBusy(true);setError('');setBuiltKey(null);setPreviewId(null);setReviewed([]);
  try{const saved=await save();builtSource=saved.id;const result=await buildBetaVocabularyPractice({document:saved.document,sourceId:saved.id,formats,allowReplace:replacement});
   const final=await saveVocabularyListToStudio({activityId:saved.id,document:result.document,expectedRevision:saved.revision});if(!final.revision)throw new Error("The save version could not be confirmed.");setSavedRevision(final.revision);setDoc(final.document);setSavedKey(vocabularyContentKey(final.document));setBuiltKey(vocabularyContentKey(final.document));setVariants(result.variants);const signature=await vocabularyFingerprint(final.document);setExpectedFingerprint(signature);setCurrentIds(result.variants.filter(v=>v.recipe?.sourceFingerprint===signature).map(v=>v.id));setPreviewId(result.variants.find(v=>formats.includes(v.format))?.id??null);setStage(2);setReplacement(false);
  }catch(cause){setError(cause instanceof Error&&/^(This activity changed in another tab|A different saved version already exists|Saved practice already exists|There is more than one|Add a meaning)/.test(cause.message)?cause.message:'Practice could not be prepared. Your saved words and device draft remain available; retry when the connection is ready.');if(builtSource)try{setVariants(await listActivitiesGeneratedFromVocabList(builtSource));}catch{/* Keep explicit error; no ready claim. */}}
  finally{working.current=false;setBusy(false);}
 }
 function go(next:number){if(working.current||recovery)return;setStage(next);setError('');}
 const issues=betaVocabularyIssues(doc,formats),selected=variants.find(v=>v.id===previewId);
 const ready=practiceCurrent&&!!selected&&reviewed.includes(selected.id)&&issues.length===0;
 const advanced=sourceId?`/teacher/activity-builder/vocabulary-lists?activity=${encodeURIComponent(sourceId)}&advanced=1${guidedEntry?"&guided=1":""}`:null;
 if(loadError)return <main className={styles.vocab}><p role="alert" className={styles.warning}>{loadError}</p><Link href="/teacher/activities" className={styles.textLink}>Return to My activities</Link></main>;
 if(!booted)return <p role="status" className="p-6">Opening your activity…</p>;
 const wordCount=doc.entries.filter(e=>e.word.trim()).length;
 return <main data-vocabulary-workflow className={styles.vocab}>
  <header className={styles.vocabHeader}>
   <div>
    <Link href="/teacher/beta/create" onClick={e=>{if(working.current)e.preventDefault();}} aria-disabled={busy} className={styles.backLink}><ArrowLeft size={16} aria-hidden="true"/>Create activity</Link>
    <h1>Vocabulary practice</h1>
    {doc.name.trim()?<p className={styles.vocabTitle}>{doc.name}</p>:null}
   </div>
   <div>
    <nav aria-label="Creation stages" className={styles.stageNav}>{stages.map((label,i)=><button type="button" key={label} data-step={i+1} aria-label={label} aria-current={stage===i?'step':undefined} disabled={busy||!!recovery} onClick={()=>go(i)}>{label}</button>)}</nav>
    <p role="status" className={styles.saveStatus} data-account-saved={accountSaved||undefined}>{busy?'Saving and preparing your practice…':accountSaved?'Saved privately to your account.':localSaved?'Draft saved on this device. Build practice or save to keep it in your account.':'Your latest changes are not safely saved. Keep this page open.'}</p>
   </div>
  </header>
  {recovery?<section role="alert" className={styles.warning}><h2>An unfinished device draft is available</h2><p>Your account version is open. Choose whether to recover the local edits; nothing has been overwritten.</p><div className={styles.actionRow}><button type="button" onClick={()=>{edit(recovery.document);setFormats(recovery.formats);setRecovery(null);setBuiltKey(null);}} className={styles.secondary}>Recover device edits</button><button type="button" onClick={()=>setRecovery(null)} className={styles.secondary}>Keep account version</button></div></section>:null}
  {error?<p role="alert" className={styles.warning}>{error}{sourceId&&error.startsWith('This activity changed in another tab')?<><button type="button" disabled={!localSaved||busy} onClick={()=>window.location.reload()} className={styles.secondary}>Review saved version</button>{!localSaved?<span className="block">Device recovery is unavailable. Copy your edits before leaving this page.</span>:null}</>:null}</p>:null}
  <fieldset disabled={busy||!!recovery} className={styles.vocabFields}>
   {stage===0?<section className={styles.vocabPanel}>
    <div className={styles.panelHeading}><div><h2><List size={21} aria-hidden="true"/>Prepare the words learners need</h2><p>Start with familiar words and clear meanings. A picture is not required.</p></div>
     <button type="button" onClick={()=>{if(doc.entries.some(e=>e.word.trim())&&!window.confirm("Replace the current words with the food example? Save any work you want to keep first."))return;const example=createBakeryVocabularyListDocument();example.id=doc.id;edit(example);}} className={styles.secondary}>Use the food-word example</button></div>
    <div className={styles.titleFields}>
     <label>Activity name<input className={field} value={doc.name} maxLength={120} onChange={e=>edit({...doc,name:e.target.value})}/></label>
     <label>Learner level<select className={field} value={doc.cefr??''} onChange={e=>edit({...doc,cefr:e.target.value||undefined})}><option value="">Choose later</option>{['A1','A2','B1','B2'].map(v=><option key={v}>{v}</option>)}</select></label>
    </div>
    <div className={styles.wordGrid}>
     {doc.entries.map((entry,i)=><fieldset key={entry.id} className={styles.wordEntry}><legend>Word {i+1}</legend>
      <label>Word<input className={field} value={entry.word} maxLength={120} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,word:e.target.value}:v)})}/></label>
      <label>Meaning<input className={field} value={entry.definitionEn??''} maxLength={500} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,definitionEn:e.target.value}:v)})}/></label>
      <label className={styles.fullRow}>Example sentence (optional)<input className={field} value={entry.example??''} maxLength={500} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,example:e.target.value}:v)})}/></label>
      {doc.entries.length>1?<button type="button" onClick={()=>edit({...doc,entries:doc.entries.filter(v=>v.id!==entry.id)})} className={`${styles.textLink} ${styles.fullRow}`}>Remove word {i+1}</button>:null}
     </fieldset>)}
    </div>
    <div className={styles.actionRow}><button type="button" disabled={doc.entries.length>=30} onClick={()=>edit({...doc,entries:[...doc.entries,{id:crypto.randomUUID(),word:''}]})} className={styles.secondary}>Add a word</button><span className={styles.muted}>{wordCount} {wordCount===1?'word':'words'} · up to 30</span></div>
   </section>:null}
   {stage===1?<div className={styles.buildLayout}>
    <aside className={styles.vocabPanel} aria-label="Your vocabulary list">
     <div className={styles.panelHeading}><h2><List size={21} aria-hidden="true"/>Your vocabulary list</h2></div>
     <p className={styles.muted}>{wordCount} {wordCount===1?'word':'words'} · {doc.cefr||'Level not selected'}</p>
     {wordCount?<ul className={styles.wordsSummary}>{doc.entries.filter(e=>e.word.trim()).map(entry=><li key={entry.id}><strong>{entry.word}</strong>{entry.definitionEn?.trim()?<small>{entry.definitionEn}</small>:null}</li>)}</ul>:<p className={styles.muted}>Add words in Prepare first.</p>}
     <button type="button" onClick={()=>go(0)} className={styles.secondary}><ArrowLeft size={16} aria-hidden="true"/>Edit words</button>
    </aside>
    <section className={styles.vocabPanel}>
     <div className={styles.panelHeading}><div><h2><ListChecks size={22} aria-hidden="true"/>Build practice</h2><p>Choose one or more ways to practise these words. Formats stay linked to your vocabulary activity.</p></div></div>
     <div className={styles.practiceCards}>{Object.entries(names).map(([format,label])=>{
      const selectedFormat=formats.includes(format as VocabCompileFormat);
      const Icon=practiceIcons[format as keyof typeof practiceIcons];
      return <label key={format} className={styles.practiceCard} data-selected={selectedFormat||undefined}>
       <span className={styles.practiceCardHeading}><Icon size={22} aria-hidden="true"/><strong>{label}</strong><input aria-label={label} type="checkbox" checked={selectedFormat} onChange={()=>{setFormats(old=>old.includes(format as VocabCompileFormat)?old.filter(f=>f!==format):[...old,format as VocabCompileFormat]);setReplacement(false);}}/></span>
       <span className={styles.practiceDescription}>{descriptions[format]}</span><PracticeExample format={format}/>
      </label>;
     })}</div>
     {issues.length?<ul className={styles.warningList}>{issues.map(issue=><li key={issue}>{issue}</li>)}</ul>:null}
     {variants.some(v=>formats.includes(v.format))?<label className={styles.replacementWarning}><input type="checkbox" checked={replacement} onChange={e=>setReplacement(e.target.checked)}/><span>Update the selected saved practice. This replaces manual edits to those generated questions/cards. Existing assignments and Classroom Wall copies stay unchanged.</span></label>:null}
     <div className={styles.buildActions}><span className={styles.countBadge}>{wordCount} {wordCount===1?'word':'words'} · {formats.length} selected</span><button type="button" disabled={issues.length>0} onClick={()=>void build()} className={styles.primary}>Build practice</button></div>
    </section>
   </div>:null}
   {stage===2?<section className={styles.vocabPanel}><div className={styles.panelHeading}><div><h2>Try your practice as a learner</h2><p>Preview the actual saved version before you use it.</p></div></div>{!accountSaved||!variants.length?<p className={styles.warning}>Save your words and build practice first.</p>:<>{!practiceCurrent?<p className={styles.warning}>You can inspect this saved version. Build or update it from the latest words before classroom use; manual edits are not replaced without your confirmation.</p>:null}<div className={styles.actionRow}>{variants.filter(v=>formats.includes(v.format)).map(v=><button type="button" key={v.id} aria-pressed={v.id===previewId} onClick={()=>setPreviewId(v.id)} className={styles.variant}>{names[v.format]??v.label}</button>)}</div>{selected?<BetaActivityPreview key={`${selected.id}:${builtKey}`} activityId={selected.id} onClose={()=>go(0)} expectedSourceFingerprint={practiceCurrent?expectedFingerprint:undefined} onReviewed={practiceCurrent?()=>setReviewed(old=>old.includes(selected.id)?old:[...old,selected.id]):undefined}/>:null}</>}
   </section>:null}
   {stage===3?<section className={styles.vocabPanel}><div className={styles.panelHeading}><div><h2>Use your activity</h2><p>{doc.name||'Your activity'} · {wordCount} words</p></div></div>{!ready?<p className={styles.warning}>Build the latest content and check the practice you want to use in Try first.</p>:<><p>Your selected practice is checked. Choose a class; students receive nothing until you confirm an assignment.</p>{classLoadError?<p role="alert" className={styles.warning}>Classes could not be loaded. Your activity is saved; return here after reloading.</p>:classes.length?<><label className="block">Class<select className={field} value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Choose a class</option>{classes.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button type="button" disabled={!choice} onClick={()=>setAssigning(true)} className={styles.primary}>Prepare assignment</button></>:<Link className={styles.textLink} href={`/teacher/classes/new?returnTo=${encodeURIComponent(`/teacher/activity-builder/vocabulary-lists?activity=${sourceId}&stage=use${guidedEntry?"&guided=1":""}`)}`}>Create a class and return to this activity</Link>}</>}</section>:null}
   <div className={styles.vocabFooter}>
    {stage>0?<button type="button" onClick={()=>go(stage-1)} className={styles.secondary}>Back</button>:null}
    <button type="button" disabled={accountSaved} onClick={()=>void saveOnly()} className={styles.secondary}>{accountSaved?'Saved to My activities':'Save to My activities'}</button>
    {stage<3?<button type="button" onClick={()=>go(stage+1)} className={stage===1?styles.secondary:styles.primary}>Continue to {stages[stage+1]}</button>:null}
   </div>
  </fieldset>
  <div className={styles.vocabLinks}>
   <Link href="/teacher/activities" onClick={e=>{if(working.current)e.preventDefault();}} aria-disabled={busy} className={styles.textLink}>My activities</Link>
   {advanced?<Link href={advanced} onClick={e=>{if(!accountSaved){e.preventDefault();setError("Save your latest words to your account before opening advanced editing.");}}} className={styles.textLink}>Open advanced editing for pictures, audio and more formats</Link>:<p className={styles.muted}>Save a word to your account to open pictures, audio and advanced editing.</p>}
  </div>
  {assigning&&selected&&ready?<AssignStudioActivityHomeworkOverlay open onClose={()=>setAssigning(false)} activityId={selected.id} activityTitle={selected.title} format={selected.format as never} classes={classes.filter(c=>c.id===choice)}/>:null}
 </main>;
}
