"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Trial = { session_id:string;state:string;expires_at:string;qa:boolean;media_cleanup_pending:boolean;
  native_trial_leases:Lead[];
  native_trial_events:{event:string;subject:string}[] };
type Lead={id:string;parent_email:string|null;revoked_at:string|null;followup_status?:string;followup_note?:string|null};
function LeadFollowup({lead,sessionId,onSaved}:{lead:Lead;sessionId:string;onSaved:()=>Promise<void>}){
  const [note,setNote]=useState(lead.followup_note??"");
  const [status,setStatus]=useState(lead.followup_status??"new");
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  const save=async()=>{
    setSaving(true);setMessage("");
    try{
      const response=await fetch("/api/admin/trial-classroom",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"followup",sessionId,leaseId:lead.id,status,note})});
      if(!response.ok)throw new Error("Could not save follow-up. Retry.");
      await onSaved();setMessage("Saved privately");
    }catch(cause){setMessage((cause as Error).message);}finally{setSaving(false);}
  };
  return <div className="mt-3 space-y-2"><label className="block">Manual follow-up status <select className="rounded border p-2" value={status} onChange={event=>setStatus(event.target.value)}>{["new","follow_up","contacted","closed"].map(value=><option key={value} value={value}>{value.replaceAll("_"," ")}</option>)}</select></label>
    <label className="block">Private note (removed after 30 days)<textarea maxLength={1000} className="mt-1 block w-full rounded border p-2" value={note} onChange={event=>setNote(event.target.value)}/></label>
    <button disabled={saving} className="rounded border p-2" onClick={()=>void save()}>Save follow-up</button><p role="status">{message}</p>
  </div>;
}
export function TrialAdmin() {
  const [trials,setTrials]=useState<Trial[]>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [minutes,setMinutes]=useState(30);
  const [qa,setQa]=useState(true);
  const [invitation,setInvitation]=useState("");
  const [now,setNow]=useState(()=>Date.now());
  const requestId=useRef<string|null>(null);
  const refreshing=useRef(false);
  const refresh=useCallback(async()=>{
    if(refreshing.current)return;
    refreshing.current=true;
    try{
    const response=await fetch("/api/admin/trial-classroom",{cache:"no-store"});
    const body=await response.json();
    if(!response.ok)throw new Error(body.error);
    setTrials(body.trials);
    setNow(Date.now());
    }finally{refreshing.current=false;}
  },[]);
  useEffect(()=>{
    const load=()=>void refresh().catch(cause=>setError(cause.message));
    void Promise.resolve().then(load);
    const timer=setInterval(load,5000);
    return()=>clearInterval(timer);
  },[refresh]);
  const command=async(action:string,sessionId?:string)=>{
    if(action==="reissue"&&!window.confirm("Release the current family’s seat and revoke their access?"))return;
    if(action==="end"&&!window.confirm("End this trial for everyone?"))return;
    setBusy(true);setError("");
    try {
      if(action==="create"&&!requestId.current)requestId.current=crypto.randomUUID();
      const response=await fetch("/api/admin/trial-classroom",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(action==="create"?{action,requestId:requestId.current,minutes,qa}:{action,sessionId})});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error);
      if(action==="create")requestId.current=null;
      if(body.invitationPath){
        const link=new URL(body.invitationPath,window.location.origin).href;
        setInvitation(link);
        try{await navigator.clipboard.writeText(link);}catch{/* Visible selectable fallback below. */}
      }
      if(body.mediaCleanupPending)setError("Access was revoked. Video cleanup is pending; use Retry video cleanup.");
      await refresh();
    }catch(cause){setError((cause as Error).message);}finally{setBusy(false);}
  };
  return <section className="space-y-6 text-slate-900">
    <div className="space-y-3 rounded-xl border bg-white p-5"><h1 className="text-2xl font-bold">Private family trials</h1>
      <p>One family seat. Use a short session to identify a learning goal, practise together, and suggest a next step.</p>
      <label>Expires after <select className="rounded border p-2" value={minutes} onChange={event=>setMinutes(Number(event.target.value))}>{[15,30,45,60].map(value=><option key={value} value={value}>{value} minutes</option>)}</select></label>
      <label className="ml-4"><input type="checkbox" checked={qa} onChange={event=>setQa(event.target.checked)}/> QA/test session</label>
      <button disabled={busy} onClick={()=>void command("create")} className="block rounded bg-teal-700 px-4 py-3 font-semibold text-white">Create trial</button>
    </div>
    {error?<p role="alert">{error}</p>:null}
    {invitation?<label className="block">Private invitation (copied when clipboard is available)<input readOnly value={invitation} onFocus={event=>event.target.select()} className="mt-2 w-full rounded border p-3"/></label>:null}
    {trials.map(trial=>{const expired=Date.parse(trial.expires_at)<=now;return <article key={trial.session_id} className="space-y-3 rounded-xl border bg-white p-5">
      <h2 className="font-bold">{expired&&["waiting","live"].includes(trial.state)?"expired":trial.state} · {trial.qa?"QA/test":"Family trial"}</h2>
      <p className="text-sm">{trial.session_id} · expires {new Date(trial.expires_at).toLocaleString()}</p>
      <div className="flex flex-wrap gap-3">
        <button disabled={busy||expired} onClick={()=>void command("invitation",trial.session_id)} className="rounded border p-2">Copy invitation</button>
        <a className="rounded border p-2" href={`/trial/${trial.session_id}`} target="_blank" rel="noreferrer">Open classroom</a>
        <button disabled={busy||expired} onClick={()=>void command("start",trial.session_id)} className="rounded border p-2">Start trial</button>
        <button disabled={busy||expired} onClick={()=>void command("reissue",trial.session_id)} className="rounded border p-2">Reissue family seat</button>
        <button disabled={busy} onClick={()=>void command("end",trial.session_id)} className="rounded border p-2">End trial</button>
        {trial.media_cleanup_pending?<button disabled={busy} onClick={()=>void command("retry",trial.session_id)} className="rounded border p-2">Retry video cleanup</button>:null}
      </div>
      {trial.native_trial_leases.map(lead=><div key={lead.id} className="rounded bg-slate-50 p-3 text-sm">
        <p>Unverified parent email: {lead.parent_email??"Removed after retention period"} {lead.revoked_at?"· seat revoked":""}</p>
        <p>Verified parent account: {trial.native_trial_events.some(event=>event.event==="verified_parent"&&event.subject===lead.id)?"confirmed":"not confirmed"} · Verified guardian relationship: {trial.native_trial_events.some(event=>event.event==="student_link"&&event.subject===lead.id)?"confirmed":"not confirmed"}</p>
        <p>New verified parent signup after admission: {trial.native_trial_events.some(event=>event.event==="verified_parent_signup"&&event.subject===lead.id)?"confirmed":"not confirmed"}</p>
        <p>Manual follow-up only. Trial contact does not establish account ownership or family access.</p>
        <LeadFollowup lead={lead} sessionId={trial.session_id} onSaved={refresh}/>
      </div>)}
    </article>;})}
  </section>;
}
