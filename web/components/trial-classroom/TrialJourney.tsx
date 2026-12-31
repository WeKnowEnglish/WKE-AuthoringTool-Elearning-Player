"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { VirtualClassroomNativeSessionView } from "@/components/virtual-classroom/VirtualClassroomNativeSessionView";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";
import styles from "./TrialJourney.module.css";

type State = { state: string; role: "host" | "member"; userId: string; snapshot: ClassroomRuntimeSnapshot | null };
export function TrialJourney({ sessionId }: { sessionId: string }) {
  const [room,setRoom] = useState<State | null>(null);
  const [invitation,setInvitation] = useState("");
  const [email,setEmail] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [complete,setComplete] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const invitationRead=useRef(false);
  const nativeOpen=!!room?.snapshot&&(room.state==="live"||room.role==="host");
  const finish=useCallback(()=>{setComplete(true);setRoom(null);},[]);
  useEffect(()=>{
    if(invitationRead.current)return;
    invitationRead.current=true;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const value=fragment.get("invite")??"";
    queueMicrotask(()=>setInvitation(value));
    // Remove the invitation before rendering the classroom or loading media.
    window.history.replaceState(null,"",window.location.pathname);
  },[]);
  useEffect(()=>{
    if(nativeOpen||complete)return;
    let disposed=false;
    let timer:ReturnType<typeof setTimeout>;
    const read=async()=>{
      try {
        const response=await fetch(`/api/trial-classroom/${sessionId}`,{cache:"no-store"});
        if (disposed) return;
        if (response.status===410) {setComplete(true);setRoom(null);return;}
        if (response.ok) {
          const next=await response.json() as State;
          if(!disposed)setRoom(current=>current?.state===next.state&&current?.role===next.role&&current?.userId===next.userId?current:next);
          setError("");
        }
        else if (response.status===403) setRoom(null);
        else setError("Connection interrupted. We’ll try again.");
      } catch {if(!disposed)setError("Waiting for your connection to return…");}
      if(!disposed)timer=setTimeout(read,1500);
    };
    void read();
    return()=>{disposed=true;clearTimeout(timer);};
  },[sessionId,attempt,nativeOpen,complete]);
  const join=async(event:React.FormEvent)=>{
    event.preventDefault();setBusy(true);setError("");
    try {
      const post=(body:unknown)=>fetch(`/api/trial-classroom/${sessionId}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const prepared=await post({action:"prepare"});
      if(!prepared.ok)throw new Error("This trial is unavailable. Ask your teacher for help.");
      const response=await post({action:"admit",invitation,email});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error);
      setEmail("");setAttempt(value=>value+1);
    }catch(cause){setError((cause as Error).message);}finally{setBusy(false);}
  };
  if(complete)return <TrialComplete sessionId={sessionId}/>;
  if(room?.snapshot && (room.state==="live" || room.role==="host")) return <div className={styles.surface}><VirtualClassroomNativeSessionView trial onTrialEnd={finish} sessionId={sessionId}
    role={room.role} userId={room.userId} displayName={room.role==="host"?"Teacher":"Trial family"} classId="" joinCode="" initialSnapshot={room.snapshot}/></div>;
  return <main className="flex min-h-dvh items-center justify-center bg-teal-50 p-5 text-slate-900"><section className="w-full max-w-md space-y-5 rounded-3xl bg-white p-6 shadow-sm">
    <p className="text-sm font-semibold text-teal-700">WeKnow English · Private family trial</p>
    <h1 className="text-2xl font-bold">{room?"Your teacher will welcome you shortly":"Let’s learn together"}</h1>
    {room?<p>You’ve joined. Keep this page open while your teacher starts the classroom.</p>:<form onSubmit={join} className="space-y-4">
      <label className="block font-semibold">Parent email<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} className="mt-2 block w-full rounded-xl border p-3"/></label>
      <p className="text-sm leading-6">We’ll keep this unverified email privately for your trial and manual follow-up, for up to 30 days. Joining does not create an account, verify ownership, or sign you up for marketing. We won’t send an automatic email. If you choose to continue afterwards, we can recognise this browser for up to 30 days to measure completion of your own verified account and family setup. <a className="underline" href="/privacy" target="_blank" rel="noreferrer">Privacy notice</a></p>
      <button disabled={busy||!invitation} className="w-full rounded-xl bg-teal-700 p-3 font-semibold text-white disabled:opacity-50">{busy?"Joining…":"Join private classroom"}</button>
      {!invitation?<p className="text-sm">Open your teacher’s full invitation link to join. If you already joined on this browser, we’ll reconnect you automatically.</p>:null}
    </form>}
    {error?<p role="alert">{error}</p>:null}
  </section></main>;
}

export function TrialComplete({sessionId}:{sessionId:string}) {
  const continueLearning=async(event:React.MouseEvent<HTMLAnchorElement>)=>{
    event.preventDefault();
    try{await fetch(`/api/trial-classroom/${sessionId}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cta"}),signal:AbortSignal.timeout(3000)});}
    catch{/* Account creation remains available even when attribution is unavailable. */}
    finally{window.location.assign("/parent/login");}
  };
  return <main className="flex min-h-dvh items-center justify-center bg-teal-50 p-5 text-slate-900"><section className="max-w-md space-y-5 rounded-3xl bg-white p-6 shadow-sm">
    <p className="font-semibold text-teal-700">Thank you for learning with us</p><h1 className="text-2xl font-bold">Keep that curiosity growing</h1>
    <p>A parent can create an account or sign in to explore the next step.</p>
    <a onClick={continueLearning} href="/parent/login" className="block rounded-xl bg-teal-700 p-3 text-center font-semibold text-white">Create a parent account or sign in</a>
    <p className="text-sm">You’ll verify your own account and use the usual child registration and family linking steps. Your trial email does not grant access to a child’s information.</p>
  </section></main>;
}
