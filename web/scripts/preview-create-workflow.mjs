// Local synthetic route fixture. No hosted requests, credentials, or learner records.
// Run from web: node scripts/preview-create-workflow.mjs
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import ts from "typescript";

const web=path.resolve(import.meta.dirname,".."), slash=web.replaceAll("\\","/");
const out=path.resolve(web,"../output/create-workflow-qa");
await fs.mkdir(out,{recursive:true});
const entry=path.join(out,"fixture.tsx");
await fs.writeFile(entry,`
import React from 'react';import {createRoot} from 'react-dom/client';
import CreatePage from '${slash}/app/teacher/(secure)/beta/create/page';
import MaterialsPage from '${slash}/app/teacher/(secure)/classroom-activities/page';
import VocabularyLayout from '${slash}/app/teacher/(secure)/activity-builder/vocabulary-lists/layout';
import {BetaVocabularyWorkspace} from '${slash}/components/teacher/beta/BetaVocabularyWorkspace';
import {BetaVocabularyEditorSession} from '${slash}/components/teacher/beta/BetaVocabularyEditorSession';
import {TeacherSecureShell} from '${slash}/components/teacher/TeacherSecureShell';
const q=new URLSearchParams(location.search),role=q.get('role')||'beta';
async function mount(){
 const ownerId='synthetic-teacher', isBeta=role==='beta';
 const props={userEmail:'synthetic@example.invalid',teacherTier:role==='plus'||role==='admin'?'plus':'light',teacherBeta:isBeta,isAdmin:role==='admin'};
 let view;
 if(location.pathname.includes('/vocabulary-lists'))view=<VocabularyLayout><BetaVocabularyEditorSession ownerId={ownerId} activityId={q.get('activity')||undefined} draftId={q.get('draft')||undefined}><BetaVocabularyWorkspace ownerId={ownerId} activityId={q.get('activity')||undefined} draftId={q.get('draft')||undefined} guidedEntry={q.get('guided')==='1'} classes={[{id:'synthetic-class',title:'English Explorers'}]}/></BetaVocabularyEditorSession></VocabularyLayout>;
 else if(location.pathname==='/teacher/classroom-activities')view=await MaterialsPage({searchParams:Promise.resolve({new:q.get('new')||undefined})});
 else view=await CreatePage();
 createRoot(document.getElementById('root')).render(<TeacherSecureShell {...props}>{view}</TeacherSecureShell>);
}
void mount();
`);
const aliases={
 "next/link":"link","next/navigation":"navigation","@/components/classroom-tools/TeacherToolkitFloat":"toolkit",
 "@/lib/auth/request-auth":"auth","@/lib/classroom-resources/access":"resource-access","@/lib/classroom-resources/client":"resource-client",
 "@/lib/activity-library":"activity-library","@/lib/teacher-access/beta-vocabulary-practice":"build-practice",
 "@/components/teacher/beta/BetaActivityPreview":"preview","@/components/teacher/AssignStudioActivityHomeworkOverlay":"assignment",
 "./ResourceWorkspace":"resource-workspace",
};
const contents={
 link:`import React from 'react';export function useLinkStatus(){return {pending:false}} export default function Link({children,prefetch,scroll,href,...p}){const url=new URL(href,location.href);if(url.origin===location.origin&&url.pathname.startsWith('/teacher/'))for(const key of ['role']){const v=new URLSearchParams(location.search).get(key);if(v&&!url.searchParams.has(key))url.searchParams.set(key,v)}return <a {...p} href={url.origin===location.origin?url.pathname+url.search+url.hash:url.href}>{children}</a>}`,
 navigation:`export function usePathname(){return location.pathname}export function useSearchParams(){return new URLSearchParams(location.search)}export function useRouter(){return {push:url=>location.assign(url),replace:url=>location.replace(url),refresh:()=>location.reload(),back:()=>history.back()}}export function redirect(u){location.assign(u)}`,
 toolkit:`export function TeacherToolkitFloat(){return null}`,
 auth:`export async function getRequestAuth(){const role=new URLSearchParams(location.search).get('role')||'beta';return {user:{id:'synthetic-teacher',app_metadata:{role:'teacher',teacher_tier:role==='plus'||role==='admin'?'plus':'light',teacher_experience:role==='beta'?'beta':undefined,admin:role==='admin'}}}}`,
 "resource-access":`export async function resourceAccess(){return {teacherId:'synthetic-teacher',host:true}}`,
 "resource-client":`export async function resourceRequest(p){window.__fixtureResourceCalls??=[];window.__fixtureResourceCalls.push(p);if(p.action==='list')return {resources:[]};throw new Error('Fixture does not create classroom resources');}`,
 "activity-library":`export async function getStudioVocabularyList(){throw new Error('No hosted account access')};export async function saveVocabularyListToStudio({document}){return {id:'synthetic-vocab',revision:'synthetic-revision',document}};export async function listActivitiesGeneratedFromVocabList(){return []}`,
 "build-practice":`export async function buildBetaVocabularyPractice({document}){return {document,variants:[]}}`,
 preview:`import React from 'react';export function BetaActivityPreview(){return <p>Local synthetic preview only.</p>}`,
 assignment:`export function AssignStudioActivityHomeworkOverlay(){return null}`,
 "resource-workspace":`import React from 'react';export function ResourceWorkspace(){return <p>Local synthetic workspace only.</p>}`,
};
await build({entryPoints:[entry],outdir:out,entryNames:"fixture",bundle:true,format:"esm",jsx:"automatic",nodePaths:[path.join(web,"node_modules")],tsconfig:path.join(web,"tsconfig.json"),define:{"process.env.NODE_ENV":'"development"'},loader:{".woff2":"empty",".png":"dataurl",".mp3":"empty",".webp":"dataurl"},plugins:[{name:"synthetic-only",setup(b){
 b.onResolve({filter:/^\/resources\//},args=>({path:args.path,external:true}));
 b.onResolve({filter:/.*/},args=>{const alias=aliases[args.path];if(alias)return {path:alias,namespace:"fixture"};});
 b.onLoad({filter:/[\\/]lib[\\/]actions[\\/].*\.ts$/},async({path:file})=>{
  const source=ts.createSourceFile(file,await fs.readFile(file,"utf8"),ts.ScriptTarget.Latest,true),names=[];
  for(const node of source.statements) if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){
   if(ts.isFunctionDeclaration(node)&&node.name)names.push(node.name.text);
   if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations)if(ts.isIdentifier(d.name))names.push(d.name.text);
  }
  return {loader:"js",contents:names.map(name=>"export const "+name+"=async()=>({ok:false,error:'Synthetic fixture only'});").join("\n")};
 });
 b.onLoad({filter:/.*/,namespace:"fixture"},({path:name})=>({loader:"jsx",resolveDir:web,contents:contents[name]}));
}}],logLevel:"warning"});
const globals=await fs.readFile(path.join(web,"app/globals.css"),"utf8");
const css=await postcss([tailwind({base:web})]).process(globals+' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif}',{from:path.join(out,"utilities.css")});
await fs.writeFile(path.join(out,"utilities.css"),css.css);
await fs.writeFile(path.join(out,"index.html"),'<!doctype html><html class="h-full"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local synthetic Create workflow</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body class="min-h-full"><div id="root"></div><script>window.process={env:{NODE_ENV:"development"}};</script><script type="module" src="/fixture.js"></script></body></html>');
const knownAssets=new Set(["/resources/classroom-checks/fruit-and-vegetables/apple.webp","/resources/classroom-checks/around-town/town.svg"]);
http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,"http://127.0.0.1").pathname;
 const file=knownAssets.has(pathname)?path.join(web,"public",pathname.slice(1)):path.join(out,["/fixture.js","/fixture.css","/utilities.css"].includes(pathname)?pathname.slice(1):"index.html");
 res.setHeader("Content-Type",file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":file.endsWith(".webp")?"image/webp":file.endsWith(".svg")?"image/svg+xml":"text/html");
 res.setHeader("Content-Security-Policy","connect-src 'self'; img-src 'self' data:; frame-src 'none'");
 try{res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end("Not found");}
}).listen(Number(process.env.PORT||4506),"127.0.0.1",()=>console.log("Create workflow synthetic fixture port "+(process.env.PORT||4506)));
