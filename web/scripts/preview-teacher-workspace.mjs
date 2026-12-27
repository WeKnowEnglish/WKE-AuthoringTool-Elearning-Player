// Local synthetic UI preview. No credentials, hosted records, or application API writes.
// Run from web: node scripts/preview-teacher-workspace.mjs
import { build } from "esbuild";
import ts from "typescript";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const require = createRequire(import.meta.url);
const web = path.resolve(import.meta.dirname, "..");
const out = path.resolve(web, "../output/teacher-workspace-qa");
await fs.mkdir(out, { recursive: true });
const entry = path.join(out, "fixture.tsx");
await fs.writeFile(entry, `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {TeacherSecureShell} from '${web.replaceAll("\\", "/")}/components/teacher/TeacherSecureShell';
import {TeacherClassesWorkspace} from '${web.replaceAll("\\", "/")}/components/teacher/TeacherClassesWorkspace';
import {TeacherClassHubClient} from '${web.replaceAll("\\", "/")}/components/teacher/class-hub/TeacherClassHubClient';
import {AdminSubnav} from '${web.replaceAll("\\", "/")}/components/teacher/admin/AdminSubnav';
import {StartBetaLive} from '${web.replaceAll("\\", "/")}/components/beta-live/StartBetaLive';
import {TeacherPageHeader,TeacherPanel} from '${web.replaceAll("\\", "/")}/components/teacher/workspace/TeacherWorkspaceUI';
const q=new URLSearchParams(location.search), role=q.get('role')||'beta';
const cls={id:'synthetic-class',title:'English Explorers',join_code:'DEMO01',archived_at:null,enrollmentCount:3,class_kind:'regular'};
const now='2026-12-27T00:00:00Z';
const lesson={id:'synthetic-lesson',classId:cls.id,teacherId:'synthetic-teacher',title:'At the market',status:'draft',objective:'Ask for items and prices.',durationMinutes:25,targetLanguage:'How much is it?',successCheck:'Learners ask and answer a price question.',notes:'',publishedAt:null,createdAt:now,updatedAt:now,steps:[{id:'step1',position:0,kind:'custom',title:'Market role-play',phase:'communicative_practice',durationMinutes:10,teacherAction:'Model a price question.',studentAction:'Practise with a partner.',config:{materialNote:'Use classroom objects.'}}]};
const roster=['Alex','Sam','Jamie'].map((name,i)=>({studentId:'synthetic-'+i,username:'demo'+i,displayName:name,learningBand:'a1',enrolledAt:now}));
const props={classId:cls.id,title:cls.title,joinCode:cls.join_code,archived:false,teacherTier:role==='plus'||role==='admin'?'plus':'light',betaMode:role==='beta',studentCount:3,pendingSentenceTotal:0,activeSession:null,roster,masteryByStudentId:{},pendingSentencesByStudentId:{},wordPacks:[],liveGameProject:{},whiteboardHistory:[],vcSessionHistory:[],lessons:[lesson],studioActivities:[],homeworkTrackDrafts:[],vocabularyLists:[],liveGameSets:[],homework:[],homeworkCompletions:[],classPosts:[],meetingSlots:[],scheduleGroupingBoard:{preferenceCollectionOpen:false,windows:[],preferences:[],firstChoiceCounts:{}},packQuizzes:[],packFlashcardSets:[],spaceItems:[],studentTabSettings:{},classKind:'regular',trialDiscovery:null,liveAction:role==='beta'?<StartBetaLive classId={cls.id} compact/>:undefined};
window.fetch=async()=>new Response(JSON.stringify({phase:'idle',classPhase:'idle',kind:'scheduled'}),{status:200,headers:{'content-type':'application/json'}});
const isDetail=location.pathname.includes('synthetic-class');
createRoot(document.getElementById('root')).render(<TeacherSecureShell userEmail="synthetic@example.invalid" teacherTier={props.teacherTier} teacherBeta={role==='beta'} isAdmin={role==='admin'}>
{location.pathname.includes('/admin')?<><TeacherPageHeader title="Admin" description="Manage access, communications and platform health."/><AdminSubnav active="hub"/><TeacherPanel><h2>Local synthetic admin preview</h2><p>No account or learner data is loaded.</p></TeacherPanel></>:isDetail?<TeacherClassHubClient {...props}/>:<TeacherClassesWorkspace classes={[cls]}/>}</TeacherSecureShell>);
`);

const result = await build({
  entryPoints: [entry], outdir: out, entryNames: "fixture", bundle: true, format: "esm", jsx: "automatic",
  nodePaths: [path.join(web, "node_modules")], tsconfig: path.join(web, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"development"', "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""' },
  loader: { ".woff2": "empty", ".mp3": "empty", ".png": "dataurl", ".svg": "dataurl" },
  plugins: [{ name: "local-fixtures-only", setup(b) {
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: "link", namespace: "fixture" }));
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "navigation", namespace: "fixture" }));
    b.onResolve({ filter: /^@\/components\/classroom-tools\/TeacherToolkitFloat$/ }, () => ({ path: "toolkit", namespace: "fixture" }));
    b.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path: name }) => ({ loader: "jsx", resolveDir: web, contents:
      name === "link" ? `import React from 'react'; export default function Link({children,prefetch,scroll,...props}){return <a {...props}>{children}</a>}` :
      name === "toolkit" ? `export function TeacherToolkitFloat(){return null}` :
      `export function usePathname(){return location.pathname} export function useSearchParams(){return new URLSearchParams(location.search)} export function useRouter(){return {push:u=>location.assign(u),replace:u=>location.assign(u),refresh:()=>{}}} export function redirect(){} export function notFound(){}`
    }));
    b.onLoad({ filter: /[\\/]lib[\\/]actions[\\/].*\.ts$/ }, async ({ path: file }) => {
      const source=ts.createSourceFile(file, await fs.readFile(file,"utf8"), ts.ScriptTarget.Latest, true);
      const names=[];
      for(const node of source.statements) if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)) {
        if(ts.isFunctionDeclaration(node)&&node.name) names.push(node.name.text);
        if(ts.isVariableStatement(node)) for(const d of node.declarationList.declarations) if(ts.isIdentifier(d.name)) names.push(d.name.text);
      }
      return {loader:'js', contents:names.map(name=>`export const ${name}=async()=>({ok:false,error:'Local fixture: changes are not saved.'});`).join('\n')};
    });
    b.onLoad({ filter: /[\\/]lib[\\/]supabase[\\/]browser\.ts$/ }, () => ({loader:'js',contents:`export function createClient(){return {auth:{getSession:async()=>({data:{session:null}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}}}` }));
  } }], logLevel: "warning", metafile: true,
});
// Tailwind scans only checked-in component code, never .env or hosted data.
const css = await postcss([tailwind({ base: web })]).process(
  '@import "tailwindcss"; @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif} button,a,summary,input,select{touch-action:manipulation}',
  { from: path.join(out,"utilities.css") },
);
await fs.writeFile(path.join(out,"utilities.css"),css.css);
await fs.writeFile(path.join(out,"index.html"),`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teacher workspace — local synthetic preview</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script>window.process={env:{NODE_ENV:"development"}};</script><script type="module" src="/fixture.js"></script></body></html>`);
console.log(`Built ${Object.keys(result.metafile.inputs).length} local modules. Server actions are fixture stubs; toolkit is omitted.`);
if (!process.argv.includes("--build-only")) http.createServer(async(req,res)=>{
  const pathname=new URL(req.url,"http://127.0.0.1").pathname;
  const file=["/fixture.js","/fixture.css","/utilities.css"].includes(pathname)?pathname.slice(1):"index.html";
  res.setHeader("Content-Type",file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.setHeader("Content-Security-Policy","connect-src 'self'; frame-src 'none'");
  try{res.end(await fs.readFile(path.join(out,file)))}catch{res.statusCode=404;res.end('Not found')}
}).listen(4319,"127.0.0.1",()=>console.log("Local preview: http://127.0.0.1:4319/teacher/classes?role=beta"));
