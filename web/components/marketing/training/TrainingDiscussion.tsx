"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import {
  DISCUSSION_PRIVACY_NOTE, TRAINING_DISCUSSION_MAX_BODY, TRAINING_DISCUSSION_MAX_NAME, TRAINING_DISCUSSION_PROMPTS,
  type PublicDiscussion, type TrainingDiscussionPrompt,
} from "@/lib/training-discussion/prompts";
import { MODULE_ONE_PATH } from "@/lib/marketing/teacher-training";

const ENDPOINT = "/api/teacher-training/discussions";
const buttonStyle = "inline-flex min-h-11 items-center justify-center rounded-xl border border-[#a8c6c0] bg-white px-3 py-2 text-sm font-bold text-[#21546b] hover:bg-[#edf5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580] disabled:cursor-not-allowed disabled:opacity-50";
const fieldStyle = "mt-2 w-full min-w-0 rounded-xl border border-[#a9c0c0] bg-white px-3 py-2.5 text-base text-[#213c47] focus:outline-2 focus:outline-offset-2 focus:outline-[#216580]";

/** Deliberately separate from the device-local reflection/question fields. Nothing
 * in the lesson draft automatically becomes a public response. */
export function TrainingDiscussion({ promptId }: { promptId: TrainingDiscussionPrompt }) {
  const prompt = TRAINING_DISCUSSION_PROMPTS[promptId];
  const heading = useId();
  const [discussion, setDiscussion] = useState<PublicDiscussion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [response, setResponse] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [withdrawPrompt, setWithdrawPrompt] = useState(false);
  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const result = await fetch(ENDPOINT+"?prompt="+encodeURIComponent(promptId), { cache:"no-store", credentials:"same-origin", signal });
      if(!result.ok)throw new Error("Discussion is temporarily unavailable.");
      const data: PublicDiscussion = await result.json();
      if (!signal?.aborted) setDiscussion(data);
    } catch {
      if (!signal?.aborted) {
        setDiscussion(null);
        setError("Discussion is temporarily unavailable. You can continue your lesson.");
      }
    } finally { if(!signal?.aborted)setLoading(false); }
  },[promptId]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(()=>{if(!controller.signal.aborted)void load(controller.signal);});
    return () => controller.abort();
  },[load]);

  async function mutate(action:"submit"|"withdraw"){
    if (busy) return;
    setBusy(true);setError("");setNotice("");
    try {
      const body=action==="submit"?{action,promptId,displayName:name,response,publicConsent:consent}:{action,promptId};
      const result=await fetch(ENDPOINT,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
      const data=await result.json();
      if(!result.ok){
        setError(typeof data.error==="string"?data.error:"Could not save your discussion response.");
        return;
      }
      setNotice(action==="submit"?"Submitted for review. It is not public yet.":"Your response has been withdrawn and is no longer public.");
      setShowForm(false);setWithdrawPrompt(false);setName("");setResponse("");setConsent(false);
      await load();
    }catch{setError("Could not save your discussion response. Please try again.");}
    finally{setBusy(false);}
  }
  return <section aria-labelledby={heading} className="min-w-0 rounded-2xl border border-[#c4dbd4] bg-[#f0f6f2] p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-[#416b61]">Teacher discussion · Optional</p>
        <h3 id={heading} className="mt-1 text-lg font-extrabold text-[#244a4c]">{prompt.title}</h3>
      </div>
      <button className={buttonStyle} type="button" disabled={loading||busy} onClick={()=>{setLoading(true);setError("");void load();}}>Refresh responses</button>
    </div>
    <p className="mt-2 text-sm font-semibold leading-relaxed text-[#385f5e]">{prompt.question}</p>
    <p className="mt-2 text-xs leading-relaxed text-[#4c6565]">Your private lesson answers stay private. Only independently shared, reviewed responses appear here (up to 30 recent responses).</p>
    {loading && <p role="status" className="mt-3 text-sm text-[#4c6565]">Loading public responses…</p>}
    {error && <p role="alert" className="mt-3 rounded-xl border border-[#e3cdbb] bg-[#fff6ec] p-3 text-sm text-[#704d31]">{error}</p>}
    {notice && <p role="status" className="mt-3 rounded-xl bg-[#deeee3] p-3 text-sm font-semibold text-[#31583f]">{notice}</p>}
    {discussion && <div className="mt-4 space-y-3">
      {discussion.responses.length===0?<p className="rounded-xl border border-dashed border-[#c2d7cf] bg-white/60 p-3 text-sm text-[#496765]">No approved responses yet. You can be the first to share a teaching idea.</p>:
        <ul aria-label="Approved public responses" className="max-h-96 space-y-2 overflow-y-auto">
          {discussion.responses.map((entry,index)=><li key={index} className="rounded-xl border border-[#d6e3de] bg-white p-3">
            <p className="break-words text-xs font-extrabold text-[#345c56]">{entry.displayName}</p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#314e54]">{entry.response}</p>
          </li>)}
        </ul>}
      {discussion.ownStatus && <div className="rounded-xl border border-[#cbdcd5] bg-white p-3 text-sm">
        <p className="font-bold">Your response: {discussion.ownStatus==="pending"?"Awaiting review":discussion.ownStatus==="approved"?"Public":discussion.ownStatus==="rejected"?"Not published":"Withdrawn"}</p>
        {discussion.ownStatus==="pending"&&<p className="mt-1 text-[#4c6666]">Only approved contributions are shown publicly.</p>}
        {discussion.ownStatus==="rejected"&&<p className="mt-1 text-[#4c6666]">This response was not published or was removed. Its text has been erased.</p>}
        {discussion.ownStatus!=="withdrawn"&&!withdrawPrompt&&<button className={buttonStyle+" mt-3"} type="button" disabled={busy} onClick={()=>setWithdrawPrompt(true)}>Withdraw my response</button>}
        {withdrawPrompt&&<div className="mt-3 rounded-lg bg-[#f8f2e9] p-3"><p>Withdraw permanently? It will no longer be public and its text will be erased. This pilot allows one response per prompt.</p><div className="mt-2 flex flex-wrap gap-2"><button className={buttonStyle} type="button" disabled={busy} onClick={()=>void mutate("withdraw")}>Confirm withdrawal</button><button className={buttonStyle} type="button" disabled={busy} onClick={()=>setWithdrawPrompt(false)}>Keep response</button></div></div>}
      </div>}
      {!discussion.ownStatus && discussion.viewer==="teacher" && !showForm && <button className={buttonStyle} type="button" onClick={()=>setShowForm(true)}>Write a public response</button>}
      {!discussion.ownStatus && discussion.viewer==="anonymous" && <Link href={`/login?portal=teacher&next=${encodeURIComponent(MODULE_ONE_PATH)}`} className={buttonStyle}>Sign in to share a response</Link>}
      {!discussion.ownStatus && discussion.viewer==="reader" && <p className="text-sm text-[#4c6565]">Anyone may read. Only active, verified teacher accounts can submit.</p>}
      {!discussion.ownStatus&&showForm&&discussion.viewer==="teacher"&&<form onSubmit={event=>{event.preventDefault();void mutate("submit");}} className="space-y-3 rounded-xl border border-[#ccded4] bg-white p-3 sm:p-4">
        <p className="text-sm font-bold">Share a separate public teaching idea</p>
        <p className="text-xs leading-relaxed text-[#516666]">{DISCUSSION_PRIVACY_NOTE}</p>
        <label className="block text-sm font-semibold">Public display name or pseudonym<input maxLength={TRAINING_DISCUSSION_MAX_NAME} required autoComplete="off" value={name} onChange={e=>setName(e.target.value)} className={fieldStyle} placeholder="e.g. Teacher River" /></label>
        <label className="block text-sm font-semibold">Public response<textarea required maxLength={TRAINING_DISCUSSION_MAX_BODY} rows={4} value={response} onChange={e=>setResponse(e.target.value)} className={fieldStyle} /></label>
        <p className="text-right text-xs text-[#516666]">{response.length} / {TRAINING_DISCUSSION_MAX_BODY}</p>
        <label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#216580]" checked={consent} onChange={e=>setConsent(e.target.checked)} />I confirm I am sharing a separate anonymized teaching response and consent to its public display with my chosen name if approved. I can withdraw it later.</label>
        <div className="flex flex-wrap gap-2"><button className={buttonStyle} type="submit" disabled={busy||!consent||name.trim().length<2||response.trim().length<12}>{busy?"Submitting…":"Submit for review"}</button><button className={buttonStyle} type="button" disabled={busy} onClick={()=>{setShowForm(false);setConsent(false);}}>Cancel</button></div>
      </form>}
    </div>}
  </section>;
}
