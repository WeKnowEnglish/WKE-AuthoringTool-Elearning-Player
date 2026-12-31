"use client";

import { useCallback, useEffect, useState } from "react";
import { TRAINING_DISCUSSION_PROMPTS, type AdminDiscussionResponse, type DiscussionEnvironment } from "@/lib/training-discussion/prompts";

const endpoint="/api/teacher-training/discussions/admin";
const buttonStyle="inline-flex min-h-11 items-center rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580]";

export function TrainingDiscussionReview(){
  const [items,setItems]=useState<AdminDiscussionResponse[]>([]);
  const [environment,setEnvironment]=useState<DiscussionEnvironment|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState<string|null>(null);
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    try{
      const result=await fetch(endpoint,{credentials:"same-origin",cache:"no-store",signal});
      if(!result.ok)throw new Error("Unable to load the discussion review queue.");
      const data:{items:AdminDiscussionResponse[];environment:DiscussionEnvironment}=await result.json();
      if(!signal?.aborted){setItems(data.items);setEnvironment(data.environment);}
    }catch{if(!signal?.aborted){setItems([]);setError("Discussion moderation is unavailable.");}}
    finally{if(!signal?.aborted)setLoading(false);}
  },[]);
  useEffect(()=>{const controller=new AbortController();queueMicrotask(()=>{if(!controller.signal.aborted)void refresh(controller.signal);});return()=>controller.abort();},[refresh]);
  async function moderate(id:string,action:"approve"|"reject"){
    if(busy)return;
    setBusy(true);setNotice("");setError("");
    try{
      const result=await fetch(endpoint,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action}),cache:"no-store"});
      if(!result.ok){const data=await result.json();setError(typeof data.error==="string"?data.error:"Could not update the response.");return;}
      setNotice(action==="approve"?"Approved. The response is now public in this environment.":"Removed or rejected. The response text has been erased.");
      setConfirm(null);
      await refresh();
    }catch{setError("Could not update the response. Refresh and try again.");}
    finally{setBusy(false);}
  }
  const groups=[{status:"pending",title:"Awaiting review"},{status:"approved",title:"Currently public"}] as const;
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <div><h2 className="font-bold text-neutral-900">Review teaching discussions</h2><p className="mt-1 text-sm text-neutral-600">Only approve appropriate teaching content without real learner names, identifiable material, contacts or abuse. Rejecting or removing erases the response.</p>{environment&&<p className="mt-2 text-xs font-bold uppercase tracking-wide text-neutral-600">Environment: {environment}</p>}</div>
      <button type="button" className={buttonStyle} disabled={loading||busy} onClick={()=>{setLoading(true);setError("");void refresh();}}>Refresh queue</button>
    </div>
    {loading&&<p role="status" className="text-sm">Loading discussion responses…</p>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice&&<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{notice}</p>}
    {!loading&&!error&&groups.map(group=>{
      const entries=items.filter(item=>item.status===group.status);
      return <section key={group.status} aria-label={group.title} className="space-y-2">
        <h2 className="text-lg font-bold text-neutral-900">{group.title} ({entries.length}{entries.length===100?"+":""})</h2>
        {entries.length===0&&<p className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600">No responses in this queue.</p>}
        {entries.map(item=><article key={item.id} className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{TRAINING_DISCUSSION_PROMPTS[item.promptId].title}</p>
          <p className="mt-1 break-words font-bold text-neutral-900">{item.displayName}</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-800">{item.response}</p>
          {confirm===item.id?<div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm"><p>This erases the public-response text permanently. Continue?</p><div className="mt-2 flex flex-wrap gap-2"><button className={buttonStyle} disabled={busy} type="button" onClick={()=>void moderate(item.id,"reject")}>Confirm {item.status==="pending"?"rejection":"removal"}</button><button className={buttonStyle} disabled={busy} type="button" onClick={()=>setConfirm(null)}>Cancel</button></div></div>:
            <div className="mt-3 flex flex-wrap gap-2">{item.status==="pending"&&<button className={buttonStyle+" !border-emerald-300 !text-emerald-800"} type="button" disabled={busy} onClick={()=>void moderate(item.id,"approve")}>Approve for public display</button>}<button className={buttonStyle} type="button" disabled={busy} onClick={()=>setConfirm(item.id)}>{item.status==="pending"?"Reject response":"Remove from public"}</button></div>}
        </article>)}
      </section>;
    })}
  </div>;
}
