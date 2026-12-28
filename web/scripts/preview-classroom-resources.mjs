// Local synthetic classroom/prepare entry points. No credentials, hosted writes,
// accounts, camera access, or learner records. Run from web with Node.
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const web = path.resolve(import.meta.dirname, '..');
const realShell = process.argv.includes('--real-shell');
const fullControls = process.argv.includes('--full-controls');
const out = path.resolve(web, '../output/classroom-resources-qa');
await fs.mkdir(out, { recursive: true });
const entry = path.join(out, 'fixture.tsx');
await fs.writeFile(entry, `
import React from 'react'; import {createRoot} from 'react-dom/client';
import {BetaLiveClassroom} from '${web.replaceAll('\\','/')}/components/beta-live/BetaLiveClassroom';
import {ResourceLibrary} from '${web.replaceAll('\\','/')}/components/classroom-resources/ResourceLibrary';
import {StartBetaLive} from '${web.replaceAll('\\','/')}/components/beta-live/StartBetaLive';
import {TeacherClassroomWindowGate} from '${web.replaceAll('\\','/')}/components/teacher/TeacherClassroomWindowGate';
const role=new URLSearchParams(location.search).get('role')||'teacher';
const original=window.fetch.bind(window);window.fetch=(url,options={})=>original(url,{...options,headers:{...options.headers,'x-fixture-role':role}});
const room={id:'20000000-0000-4000-8000-000000000001',teacher_id:'10000000-0000-4000-8000-000000000001',invitation:'40000000-0000-4000-8000-000000000001',title:'Local synthetic class',status:'active',activity_id:null,screen_index:0,revision:0,expires_at:'2099-01-01T00:00:00Z'};
const roomView=<BetaLiveClassroom sessionId={room.id} invitation={room.invitation} userId={role==='teacher'?room.teacher_id:'50000000-0000-4000-8000-000000000001'} initialSession={room} previewMode={{study:true,media:'daily'}}/>;
createRoot(document.getElementById('root')).render(location.pathname.includes('/teacher/classroom-activities')?<ResourceLibrary/>:location.pathname==='/teacher/beta/live'?<main style={{padding:32}}><h1>Synthetic teaching desk</h1><StartBetaLive/></main>:${realShell}&&role==='teacher'?<TeacherClassroomWindowGate returnHref="/teacher/beta/live">{roomView}</TeacherClassroomWindowGate>:roomView);
`);
if (fullControls) await fs.writeFile(entry, await fs.readFile(path.join(web, 'scripts/fixtures/teacher-controls-review.tsx'), 'utf8'));
const result = await build({ entryPoints: [entry], outdir: out, entryNames: 'fixture', bundle: true, format: 'esm', jsx: 'automatic', metafile: true,
  nodePaths: [path.join(web,'node_modules')], tsconfig: path.join(web,'tsconfig.json'),
  define: { 'process.env.NODE_ENV': '"development"' }, loader: { '.woff2':'empty', '.png':'dataurl', '.mp3':'empty' },
  plugins: [{ name: 'synthetic-connections', setup(b) {
    if (fullControls) b.onResolve({filter:/useDailyCall$/},()=>({path:'managed-daily',namespace:'fixture'}));
    b.onLoad({filter:/[\\/]lib[\\/]actions[\\/].*\.ts$/},async({path:file})=>{
      const source=ts.createSourceFile(file,await fs.readFile(file,'utf8'),ts.ScriptTarget.Latest,true), names=[];
      for(const node of source.statements)if(node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword)){
        if(ts.isFunctionDeclaration(node)&&node.name)names.push(node.name.text);
        if(ts.isVariableStatement(node))for(const declaration of node.declarationList.declarations)if(ts.isIdentifier(declaration.name))names.push(declaration.name.text);
      }
      return {loader:'js',contents:names.map(name=>`export const ${name}=async()=>({ok:false,error:'Synthetic fixture only'});`).join('\n')};
    });
    b.onResolve({filter:/^next\/link$/},()=>({path:'link',namespace:'fixture'}));
    b.onResolve({filter:/^next\/dynamic$/},()=>({path:'dynamic',namespace:'fixture'}));
    b.onResolve({filter:/^@\/lib\/supabase\/client$/},()=>({path:'supabase',namespace:'fixture'}));
    b.onResolve({filter:/^next\/navigation$/},()=>({path:'navigation',namespace:'fixture'}));
    if (realShell) b.onResolve({filter:/^@daily-co\/daily-js$/},()=>({path:path.join(web,'scripts/fixtures/classroom-daily.mjs')}));
    else b.onResolve({filter:/^@\/components\/virtual-classroom\/daily\/ClassroomDailyMedia$/},()=>({path:'daily',namespace:'fixture'}));
    b.onLoad({filter:/.*/,namespace:'fixture'},({path:name})=>({loader:'jsx',resolveDir:web,contents:
      name==='managed-daily'?`import {useMemo,useEffect} from 'react';import Daily from '@daily-co/daily-js';export function useDailyCall(){const call=useMemo(()=>Daily.createCallObject(),[]);useEffect(()=>()=>call.destroy(),[call]);return {phase:'joined',customCall:call,customMedia:{teacherId:'10000000-0000-4000-8000-000000000001',recording:false,transcribing:false},containerRef:{current:null},setExpanded(){},connect(){},requestFullscreen(){},retryProbe(){},cancelRecovery(){},reconnecting:false}}`:
      name==='link'?`import React from 'react';export default function Link({children,prefetch,scroll,...p}){return <a {...p}>{children}</a>}`:
      name==='dynamic'?`import React,{lazy,Suspense} from 'react';export default function dynamic(load){const View=lazy(()=>load().then(m=>({default:m.default||m})));return function Dynamic(p){return <Suspense fallback={<p>Opening…</p>}><View {...p}/></Suspense>}}`:
      name==='supabase'?`export function createClient(){return {channel(){return {on(){return this},subscribe(){return this}}},removeChannel(){}}}`:
      name==='navigation'?`export function useRouter(){return {push(url){location.assign(url)},refresh(){}}}`:
      `import React,{useMemo,useEffect} from 'react';export function ClassroomDailyMedia(p){const call=useMemo(()=>{const role=new URLSearchParams(location.search).get('role')||'teacher';const other=role==='teacher'?'student':'teacher';const events=new Map();const channel=new BroadcastChannel('synthetic-classroom-media');const call={on(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn);return call},off(name,fn){events.get(name)?.delete(fn);return call},isDestroyed(){return false},participants(){return {[role]:{session_id:role,local:true,user_id:role==='teacher'?'10000000-0000-4000-8000-000000000001':'50000000-0000-4000-8000-000000000001'},[other]:{session_id:other,local:false,user_id:other==='teacher'?'10000000-0000-4000-8000-000000000001':'50000000-0000-4000-8000-000000000001'}}},sendAppMessage(data,to){channel.postMessage({fromId:role,data,to})}};channel.onmessage=event=>{if(!event.data.to||event.data.to===role)events.get('app-message')?.forEach(fn=>fn(event.data))};return call},[]);useEffect(()=>{p.onCall?.(call);return()=>p.onCall?.(null)},[call,p.onCall]);return <div className={p.className} data-synthetic-media><div>{p.trayHeader}</div><p style={{textAlign:'center',padding:12}}>Synthetic video connection — camera off</p><div style={{display:'flex',gap:8,justifyContent:'center'}}>{p.roomActions(()=>{})}</div></div>}`
    }));
  }}], logLevel:'warning' });
const forbidden = Object.keys(result.metafile.inputs).filter(file => /[\\/]@liveblocks[\\/]/.test(file));
// Beta's new resource graph should not pull in any Liveblocks implementation.
if (!fullControls && forbidden.length) throw new Error(`Unexpected legacy connection in fixture: ${forbidden.length} modules`);
await fs.writeFile(path.join(out,'bundle-inputs.json'),JSON.stringify(Object.keys(result.metafile.inputs),null,2));
const css=await postcss([tailwind({base:web})]).process((await fs.readFile(path.join(web, "app/globals.css"), "utf8")) + ' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif} button,input,select,a{touch-action:manipulation}',{from:path.join(out,'utilities.css')});
await fs.writeFile(path.join(out,'utilities.css'),css.css);
await fs.writeFile(path.join(out,'index.html'),`<!doctype html><html class="h-full"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local synthetic classroom activities</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body class="min-h-full"><div id="root"></div><script>window.process={env:{NODE_ENV:'development'}};</script><script type="module" src="/fixture.js"></script></body></html>`);
await build({entryPoints:[path.join(web,'lib/classroom-resources/crdt.ts')],bundle:true,platform:'node',format:'cjs',outfile:path.join(out,'merge.cjs'),packages:'external',tsconfig:path.join(web,'tsconfig.json')});
const {mergeResource,createResourceDocument,savedDeckSlides}=require(path.join(out,'merge.cjs'));
const Y=require('yjs');
const resources=new Map(), bindings=new Map();let lessonRevision=0;
const roomId='20000000-0000-4000-8000-000000000001';
const emptyRoom=()=>({resource_id:null,slide_index:0,slide_id:null,slide_content_revision:0,revision:0});
if (!process.argv.includes('--build-only')) http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const send=(value,status=200)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value));};
  if(url.pathname.startsWith('/api/')){
    let raw='';for await(const chunk of req) raw+=chunk;
    const body=raw?JSON.parse(raw):{};const host=req.headers['x-fixture-role']!=='student';
    const session={id:roomId,teacher_id:'10000000-0000-4000-8000-000000000001',invitation:'40000000-0000-4000-8000-000000000001',title:'Local synthetic class',status:'active',activity_id:null,screen_index:0,revision:lessonRevision,expires_at:'2099-01-01T00:00:00Z'};
    if(url.pathname==='/api/beta-live'){
      if(body.action==='activities')return send({activities:[]});
      if(body.action==='present')session.revision=++lessonRevision;
      return send({session,responses:[],host,token:'synthetic-only',roomUrl:'http://127.0.0.1',serverNow:Date.now()});
    }
    if(url.pathname!=='/api/classroom-resources')return send({error:'Local fixture only'},404);
    const binding=bindings.get(body.roomId)||emptyRoom();
    if(body.action==='room')return send({room:binding});
    if(body.action==='list')return host?send({resources:[...resources.values()].map(({id,title,kind})=>({id,title,kind}))}):send({error:'Teacher only'},403);
    if(body.action==='create'){
      if(!host)return send({error:'Teacher only'},403);
      const doc=createResourceDocument(body.kind);
      const resource={id:crypto.randomUUID(),title:body.title,kind:body.kind,state:Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64'),revision:0};doc.destroy();resources.set(resource.id,resource);return send({resource});
    }
    if(body.action==='select'||body.action==='slide'){
      if(!host)return send({error:'Teacher only'},403);
      if(body.revision!==binding.revision||body.action==='slide'&&binding.resource_id!==body.id)return send({error:'Classroom changed. Retry your selection.'},409);
      const resource=resources.get(body.id);let index=0,slideId=null;
      if(resource?.kind==='presentation'){
        const slides=savedDeckSlides(resource.state);
        index=body.action==='slide'?(body.slideId?slides.findIndex(slide=>slide.id===body.slideId):body.index):0;
        if(index<0||index>=slides.length)return send({error:'Slide not saved yet, or removed. Retry your selection.'},409);
        slideId=slides[index].id;
      }
      const next={resource_id:body.id,slide_index:index,slide_id:slideId,slide_content_revision:resource?.revision??0,revision:binding.revision+1};bindings.set(body.roomId,next);return send({room:next});
    }
    const resource=resources.get(body.id);if(!resource)return send({error:'Activity unavailable'},404);
    if(body.action==='update'){
      if(!host&&resource.kind!=='document')return send({error:'Teacher edits slides'},403);
      try{resource.state=mergeResource(resource.state,body.update,resource.kind);resource.revision++;}catch{return send({error:'Unsupported content'},422);}
    }
    return send({resource,editable:host||resource.kind==='document'});
  }
  const filename=['/fixture.js','/fixture.css','/utilities.css'].includes(url.pathname)?url.pathname.slice(1):'index.html';
  res.setHeader('content-type',filename.endsWith('.js')?'text/javascript':filename.endsWith('.css')?'text/css':'text/html');
  res.setHeader('Content-Security-Policy',"connect-src 'self'; frame-src 'none'");
  try{res.end(await fs.readFile(path.join(out,filename)))}catch{res.statusCode=404;res.end();}
}).listen(Number(process.env.PORT || 4331),'127.0.0.1',()=>console.log('Local fixtures ready on port '+(process.env.PORT || 4331)));
