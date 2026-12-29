"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import Link from "next/link";
export default function WhiteboardArchiveLookup(){
 const router=useRouter();const [code,setCode]=useState("");
 return <main className="mx-auto max-w-md space-y-4 p-6">
   <h1 className="text-2xl font-bold">Saved whiteboards</h1>
   <p>Older whiteboards are now read-only. Sign in and enter an old board code to view saved submissions. For a live board, join the teacher&apos;s classroom.</p>
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();if(/^[a-z0-9_-]{1,180}$/i.test(code.trim()))router.push(`/whiteboard/${encodeURIComponent(code.trim())}`)}}>
    <label className="block font-semibold">Board code<input value={code} maxLength={180} onChange={e=>setCode(e.target.value)} className="block w-full rounded border p-2"/></label>
    <button disabled={!code.trim()} className="rounded bg-slate-900 px-4 py-2 text-white">View saved work</button>
   </form><Link className="underline" href="/virtual-classroom/join">Join live classroom</Link>
 </main>;
}
