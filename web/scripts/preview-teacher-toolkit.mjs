// Local synthetic UI preview; no credentials, network backend or student data.
import {build} from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
const web=path.resolve(import.meta.dirname,"..");
const out=path.resolve(web,"../output/teacher-toolkit-qa");
await fs.mkdir(out,{recursive:true});
const entry=path.join(out,"entry.tsx");
await fs.writeFile(entry,`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {usePathname} from 'next/navigation';
import {TeacherSecureShell} from '@/components/teacher/TeacherSecureShell';
import {TeacherToolsWorkspace} from '@/components/classroom-tools/TeacherToolsWorkspace';
import {TeacherPageHeader} from '@/components/teacher/workspace/TeacherWorkspaceUI';
import {GlobalTimerPanelContent} from '@/components/virtual-classroom/GlobalTimerPanel';
import {DicePanelContent} from '@/components/virtual-classroom/DicePanel';
import {StudentPickerPanelContent} from '@/components/virtual-classroom/StudentPickerPanel';
import {createIdleGlobalTimer} from '@/lib/classroom-tools/timer';
import {createEmptyRandomiser} from '@/lib/classroom-tools/dice';
import {createEmptyPickerState} from '@/lib/classroom-tools/picker';
function App(){
 const [owner,setOwner]=useState('teacher-a'); const pathname=usePathname();
 const role=new URLSearchParams(location.search).get('role')||'beta';
 window.switchSyntheticOwner=()=>setOwner(o=>o==='teacher-a'?'teacher-b':'teacher-a');
 window.liveCommands??=[];
 const command=async c=>{window.liveCommands.push(c)};
 return <TeacherSecureShell userEmail={owner+'@example.invalid'} userId={owner} teacherTier={role==='plus'?'plus':'light'} teacherBeta={role==='beta'} isAdmin={role==='admin'}>
  {pathname==='/teacher/tools'?<TeacherToolsWorkspace liveHref={role==='beta'?'/teacher/beta/live':role==='plus'?'/teacher/virtual-classroom/host':null}/>:pathname==='/teacher/virtual-classroom/fixture'?<div><GlobalTimerPanelContent timer={createIdleGlobalTimer()} busy={false} onCommand={command}/><DicePanelContent role="host" randomiser={createEmptyRandomiser()} busy={false} onCommand={command}/><StudentPickerPanelContent sessionId="fixture" members={[{id:"synthetic-member",name:"Demo student",role:"member"}]} picker={createEmptyPickerState(["synthetic-member"])} busy={false} onCommand={command}/></div>:<TeacherPageHeader title="Teaching desk"/>}
 </TeacherSecureShell>;
}
createRoot(document.getElementById('root')).render(<App/>);
`);
await build({entryPoints:[entry],outdir:out,entryNames:"fixture",bundle:true,format:"esm",jsx:"automatic",tsconfig:path.join(web,"tsconfig.json"),define:{"process.env.NODE_ENV":'"development"'},loader:{".woff2":"empty",".png":"dataurl",".svg":"dataurl"},plugins:[{name:"synthetic-navigation",setup(b){
 b.onResolve({filter:/^next\/link$/},()=>({path:"link",namespace:"fixture"}));
 b.onResolve({filter:/^next\/navigation$/},()=>({path:"nav",namespace:"fixture"}));
 b.onResolve({filter:/^@\/components\/auth\/SignOutForm$/},()=>({path:"signout",namespace:"fixture"}));
 b.onLoad({filter:/.*/,namespace:"fixture"},({path:p})=>({loader:"jsx",resolveDir:web,contents:p==="signout"?"export function SignOutForm(){return null}":p==="link"?`import React from 'react';export function useLinkStatus(){return {pending:false}} export default function Link({href,children,prefetch,scroll,replace,...props}){return <a {...props} href={href} onClick={e=>{props.onClick?.(e);if(e.defaultPrevented)return;const url=new URL(href,location.href);if(url.origin!==location.origin)return;e.preventDefault();if(!url.searchParams.has('role'))url.searchParams.set('role',new URLSearchParams(location.search).get('role')||'beta');history.pushState(null,'',url);dispatchEvent(new PopStateEvent('popstate'))}}>{children}</a>}`:`import {useSyncExternalStore} from 'react';const sub=f=>{addEventListener('popstate',f);return()=>removeEventListener('popstate',f)};export function usePathname(){return useSyncExternalStore(sub,()=>location.pathname)} export function useSearchParams(){return new URLSearchParams(useSyncExternalStore(sub,()=>location.search))}export function useRouter(){return{push:u=>location.assign(u)}}`}));
}}]});
const css=await postcss([tailwind({base:web})]).process((await fs.readFile(path.join(web,"app/globals.css"),"utf8"))+' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif}',{from:path.join(out,"utilities.css")});
await fs.writeFile(path.join(out,"utilities.css"),css.css);
await fs.writeFile(path.join(out,"index.html"),`<!doctype html><html class="h-full"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Teacher toolkit synthetic fixture</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`);
if(!process.argv.includes("--build-only")) http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,"http://127.0.0.1").pathname;
 const file=["/fixture.js","/fixture.css","/utilities.css"].includes(pathname)?pathname.slice(1):"index.html";
 res.setHeader("Content-Type",file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":"text/html");
 res.setHeader("Content-Security-Policy","connect-src 'self';frame-src 'none'");
 res.end(await fs.readFile(path.join(out,file)));
}).listen(Number(process.env.PORT||4321),"127.0.0.1",()=>console.log("http://127.0.0.1:4321/teacher/tools"));
