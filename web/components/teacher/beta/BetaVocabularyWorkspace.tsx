"use client";
import { vocabularyFingerprint } from "@/lib/activity-builder/vocabulary-list/fingerprint";

import Link from "next/link";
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
const field="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2";
type Props={ownerId:string;activityId?:string;draftId?:string;initialStage?:string;initialVariant?:string;classes:readonly {id:string;title:string}[];classLoadError?:boolean};
export function BetaVocabularyWorkspace({ownerId,activityId,draftId,initialStage,initialVariant,classes,classLoadError=false}:Props){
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
 const advanced=sourceId?`/teacher/activity-builder/vocabulary-lists?activity=${encodeURIComponent(sourceId)}&advanced=1`:null;
 if(loadError)return <main className="mx-auto max-w-4xl space-y-4 p-6"><p role="alert">{loadError}</p><Link href="/teacher/activities" className="underline">Return to My activities</Link></main>;
 if(!booted)return <p role="status" className="p-6">Opening your activity…</p>;
 return <main className="mx-auto w-full max-w-4xl space-y-5 p-4 sm:p-6">
  <header className="space-y-3"><Link href="/teacher/activities" onClick={e=>{if(working.current)e.preventDefault();}} aria-disabled={busy} className="text-sm text-teal-800 underline">← My activities</Link><h1 className="text-2xl font-semibold">{doc.name.trim()||'New vocabulary activity'}</h1>
   <p role="status" className={error?'text-amber-900':'text-stone-600'}>{busy?'Saving and preparing your practice…':accountSaved?'Saved privately to your account.':localSaved?'Draft saved on this device. Build practice or save to keep it in your account.':'Your latest changes are not safely saved. Keep this page open.'}</p>
   <nav aria-label="Creation stages" className="flex flex-wrap gap-2">{stages.map((label,i)=><button type="button" key={label} aria-current={stage===i?'step':undefined} disabled={busy||!!recovery} onClick={()=>go(i)} className={`rounded-lg border px-4 py-2 ${stage===i?'bg-teal-800 text-white':'bg-white'}`}>{label}</button>)}</nav>
  </header>
  {recovery?<section role="alert" className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4"><h2 className="font-semibold">An unfinished device draft is available</h2><p>Your account version is open. Choose whether to recover the local edits; nothing has been overwritten.</p><button type="button" onClick={()=>{edit(recovery.document);setFormats(recovery.formats);setRecovery(null);setBuiltKey(null);}} className="mr-3 rounded border px-3 py-2">Recover device edits</button><button type="button" onClick={()=>setRecovery(null)} className="rounded border px-3 py-2">Keep account version</button></section>:null}
  {error?<p role="alert" className="rounded-lg bg-amber-50 p-4 text-amber-950">{error}{sourceId&&error.startsWith('This activity changed in another tab')?<><button type="button" disabled={!localSaved||busy} onClick={()=>window.location.reload()} className="ml-3 rounded border px-3 py-2">Review saved version</button>{!localSaved?<span className="block">Device recovery is unavailable. Copy your edits before leaving this page.</span>:null}</>:null}</p>:null}
  <fieldset disabled={busy||!!recovery} className="min-w-0 space-y-4">
   {stage===0?<section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Prepare the words learners need</h2><p className="text-sm text-stone-600">Start with a few familiar words and clear meanings. Meaning questions use these clues; a picture is not required.</p>
    <button type="button" onClick={()=>{if(doc.entries.some(e=>e.word.trim())&&!window.confirm("Replace the current words with the food example? Save any work you want to keep first."))return;const example=createBakeryVocabularyListDocument();example.id=doc.id;edit(example);}} className="rounded-lg border px-3 py-2">Use the food-word example</button>
    <label className="block">Activity name<input className={field} value={doc.name} maxLength={120} onChange={e=>edit({...doc,name:e.target.value})}/></label>
    <label className="block">Learner level<select className={field} value={doc.cefr??''} onChange={e=>edit({...doc,cefr:e.target.value||undefined})}><option value="">Choose later</option>{['A1','A2','B1','B2'].map(v=><option key={v}>{v}</option>)}</select></label>
    {doc.entries.map((entry,i)=><fieldset key={entry.id} className="grid gap-3 rounded-lg border border-stone-200 p-4 sm:grid-cols-2"><legend className="px-2 text-sm">Word {i+1}</legend>
     <label>Word<input className={field} value={entry.word} maxLength={120} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,word:e.target.value}:v)})}/></label>
     <label>Meaning<input className={field} value={entry.definitionEn??''} maxLength={500} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,definitionEn:e.target.value}:v)})}/></label>
     <label className="sm:col-span-2">Example sentence (optional)<input className={field} value={entry.example??''} maxLength={500} onChange={e=>edit({...doc,entries:doc.entries.map(v=>v.id===entry.id?{...v,example:e.target.value}:v)})}/></label>
     {doc.entries.length>1?<button type="button" onClick={()=>edit({...doc,entries:doc.entries.filter(v=>v.id!==entry.id)})} className="text-left text-sm underline">Remove word {i+1}</button>:null}
    </fieldset>)}
    <button type="button" disabled={doc.entries.length>=30} onClick={()=>edit({...doc,entries:[...doc.entries,{id:crypto.randomUUID(),word:''}]})} className="rounded-lg border px-3 py-2">Add a word</button>
   </section>:null}
   {stage===1?<section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Choose how learners practise</h2><p>These formats stay linked to this vocabulary activity.</p>{Object.entries(names).map(([format,label])=><label key={format} className="flex gap-3 rounded-lg border p-3"><input type="checkbox" checked={formats.includes(format as VocabCompileFormat)} onChange={()=>{setFormats(old=>old.includes(format as VocabCompileFormat)?old.filter(f=>f!==format):[...old,format as VocabCompileFormat]);setReplacement(false);}}/>{label}</label>)}
    {issues.length?<ul className="list-disc pl-5 text-sm text-amber-950">{issues.map(issue=><li key={issue}>{issue}</li>)}</ul>:null}
    {variants.some(v=>formats.includes(v.format))?<label className="flex gap-3 rounded border border-amber-300 bg-amber-50 p-4"><input type="checkbox" checked={replacement} onChange={e=>setReplacement(e.target.checked)}/><span>Update the selected saved practice. This replaces manual edits to those generated questions/cards. Existing assignments and Classroom Wall copies stay unchanged.</span></label>:null}
    <button type="button" disabled={issues.length>0} onClick={()=>void build()} className="rounded-lg bg-teal-800 px-4 py-3 font-semibold text-white">Build practice</button>
   </section>:null}
   {stage===2?<section className="space-y-4"><h2 className="text-lg font-semibold">Try your practice as a learner</h2>{!accountSaved||!variants.length?<p className="rounded-lg bg-amber-50 p-4">Save your words and build practice first.</p>:<>{!practiceCurrent?<p className="rounded-lg bg-amber-50 p-4">You can inspect this saved version. Build or update it from the latest words before classroom use; manual edits are not replaced without your confirmation.</p>:null}<div className="flex flex-wrap gap-2">{variants.filter(v=>formats.includes(v.format)).map(v=><button type="button" key={v.id} aria-pressed={v.id===previewId} onClick={()=>setPreviewId(v.id)} className="rounded-lg border bg-white px-3 py-2">{names[v.format]??v.label}</button>)}</div>{selected?<BetaActivityPreview key={`${selected.id}:${builtKey}`} activityId={selected.id} onClose={()=>go(0)} expectedSourceFingerprint={practiceCurrent?expectedFingerprint:undefined} onReviewed={practiceCurrent?()=>setReviewed(old=>old.includes(selected.id)?old:[...old,selected.id]):undefined}/>:null}</>}
   </section>:null}
   {stage===3?<section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Use your activity</h2><p>{doc.name||'Your activity'} · {doc.entries.filter(e=>e.word.trim()).length} words</p>{!ready?<p className="rounded-lg bg-amber-50 p-4">Build the latest content and check the practice you want to use in Try first.</p>:<><p>Your selected practice is checked. Choose a class; students receive nothing until you confirm an assignment.</p>{classLoadError?<p role="alert">Classes could not be loaded. Your activity is saved; return here after reloading.</p>:classes.length?<><label className="block">Class<select className={field} value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Choose a class</option>{classes.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button type="button" disabled={!choice} onClick={()=>setAssigning(true)} className="rounded-lg bg-teal-800 px-4 py-3 text-white">Prepare assignment</button></>:<Link className="font-semibold text-teal-800 underline" href={`/teacher/classes/new?returnTo=${encodeURIComponent(`/teacher/activity-builder/vocabulary-lists?activity=${sourceId}&stage=use`)}`}>Create a class and return to this activity</Link>}</>}</section>:null}
   <div className="flex flex-wrap gap-3">{stage>0?<button type="button" onClick={()=>go(stage-1)} className="rounded-lg border bg-white px-4 py-2">Back</button>:null}{stage<3?<button type="button" onClick={()=>go(stage+1)} className="rounded-lg bg-teal-800 px-4 py-2 text-white">Continue to {stages[stage+1]}</button>:null}<button type="button" disabled={accountSaved} onClick={()=>void saveOnly()} className="rounded-lg border bg-white px-4 py-2">{accountSaved?'Saved to My activities':'Save to My activities'}</button></div>
  </fieldset>
  {advanced?<Link href={advanced} onClick={e=>{if(!accountSaved){e.preventDefault();setError("Save your latest words to your account before opening advanced editing.");}}} className="inline-block text-sm text-teal-800 underline">Open advanced editing for pictures, audio and more formats</Link>:<p className="text-sm text-stone-600">Save a word to your account to open pictures, audio and advanced editing.</p>}
  {assigning&&selected&&ready?<AssignStudioActivityHomeworkOverlay open onClose={()=>setAssigning(false)} activityId={selected.id} activityTitle={selected.title} format={selected.format as never} classes={classes.filter(c=>c.id===choice)}/>:null}
 </main>;
}
