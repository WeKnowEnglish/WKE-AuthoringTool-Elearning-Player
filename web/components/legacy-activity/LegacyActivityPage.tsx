import Link from "next/link";
import type { ReactNode } from "react";
import { legacyArchivePath, loadLegacyArchive, parseArchivePage, type LegacyActivityKind } from "@/lib/legacy-activity/archive";

function Drawing({value}:{value:unknown}){
  const strokes=(value as {strokes?:unknown[]}|null)?.strokes;
  if(!Array.isArray(strokes) || !strokes.length)return null;
  const paths=strokes.slice(0,200).flatMap(raw=>{
    const s=raw as {points?:unknown[];color?:unknown;width?:unknown}|null;
    if(!Array.isArray(s?.points))return [];
    const pts=s.points.slice(0,2000).flatMap(rawPoint=>{
      const p=rawPoint as {x?:unknown;y?:unknown}|null;
      return typeof p?.x==="number"&&Number.isFinite(p.x)&&typeof p.y==="number"&&Number.isFinite(p.y)?[`${Math.max(0,Math.min(480,p.x))},${Math.max(0,Math.min(220,p.y))}`]:[];
    });
    if(!pts.length)return [];
    return [{points:pts.join(" "),color:typeof s.color==="string"&&/^#[a-f0-9]{6}$/i.test(s.color)?s.color:"#0f172a",width:typeof s.width==="number"&&Number.isFinite(s.width)?Math.max(1,Math.min(24,s.width)):3}];
  });
  return <svg aria-label="Saved card drawing" role="img" viewBox="0 0 480 220" className="w-full max-w-xl rounded border bg-white">
    {paths.map((p,i)=><polyline key={i} points={p.points} stroke={p.color} strokeWidth={p.width} fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
  </svg>;
}

export async function LegacyActivityPage({kind,id,page,legacy}:{kind:LegacyActivityKind;id:string;page?:unknown;legacy:ReactNode}){
  const result=await loadLegacyArchive({kind,id,page:parseArchivePage(page)});
  if(result.kind==="live")return legacy;
  if(result.kind!=="archive")return <main className="mx-auto max-w-xl space-y-4 p-6 text-slate-800">
    <h1 className="text-xl font-bold">Saved activity</h1>
    <p>{result.kind==="sign-in"?"Sign in to view your saved work.":result.kind==="unavailable"?"Saved work is temporarily unavailable. Please retry.":"This saved activity is not available to your account."}</p>
    {result.kind==="sign-in"?<Link className="underline" href="/login">Sign in</Link>:<Link className="underline" href="/">Return to WeKnow English</Link>}
  </main>;
  const archiveHref=legacyArchivePath(kind,id);
  return <main className="mx-auto max-w-3xl space-y-5 p-4 text-slate-800 sm:p-8">
    <header className="space-y-2"><p className="font-semibold text-slate-500">Historical submissions · read-only</p>
      <h1 className="text-2xl font-bold">{result.title}</h1>
      <p>New classroom work uses the shared document, whiteboard and Activity Builder. This page contains only saved submission snapshots, not unsaved drafts from the retired live editor.</p>
      {result.rows.length>0?<a className="font-semibold underline" href={`${archiveHref}?page=${result.page}`}>Download saved snapshots on this page (JSON)</a>:null}
    </header>
    {!result.rows.length?<div className="rounded-lg border p-4">No saved submission snapshots are available on this page for your account. Unsaved drafts may still exist in the old provider; no old room or records have been deleted by this archive.</div>:null}
    {result.rows.map((row,i)=><article key={row.id} className="space-y-3 rounded-xl border bg-white p-4">
      <h2 className="font-bold">Submission {(result.page-1)*40+i+1} · revision {row.revision}</h2>
      <p className="text-sm text-slate-600">{row.owner_type} · {row.submitted_at?.slice(0,10)}</p>
      {kind==="whiteboard"&&row.board_id?<a className="font-semibold underline" href={`/api/whiteboard/${encodeURIComponent(id)}/export?boardId=${encodeURIComponent(row.board_id)}&format=svg`}>Export latest saved board (SVG)</a>:null}
      {kind==="document"?<p className="whitespace-pre-wrap break-words">{row.plain_text||"No text preview available. Download the saved snapshot."}</p>:kind==="word_cards"?<>
        <h3 className="text-lg font-bold">{row.assigned_word}</h3><p className="whitespace-pre-wrap">{row.definition}</p><p className="italic whitespace-pre-wrap">{row.example_sentence}</p><Drawing value={row.drawing_json}/>
      </>:typeof row.preview_data_url==="string"&&row.preview_data_url.length<2_000_000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(row.preview_data_url)?<img alt="Saved whiteboard preview" src={row.preview_data_url} className="w-full rounded border"/>:row.preview_path?<img alt="Saved whiteboard preview" src={`/api/whiteboard/preview?path=${encodeURIComponent(row.preview_path)}`} className="w-full rounded border"/>:<p>No saved thumbnail. The full submitted board is included in the JSON download.</p>}
    </article>)}
    <nav className="flex justify-between">{result.page>1?<Link href={`?page=${result.page-1}`} className="underline">Previous</Link>:<span/>}
      {result.hasMore?<Link href={`?page=${result.page+1}`} className="underline">Next</Link>:null}</nav>
    <Link className="underline font-semibold" href={result.role==="teacher"?"/teacher/classes":"/primary"}>Return to classes</Link>
  </main>;
}
