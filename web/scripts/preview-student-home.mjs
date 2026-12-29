// Real home entry components, synthetic in-browser fixtures only. No hosted data or credentials.
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import ts from 'typescript';
const web=path.resolve(import.meta.dirname,'..');
const out=path.resolve(web,'../output/student-home-qa');
await fs.mkdir(out,{recursive:true});
const entry=path.join(out,'fixture.tsx');
const from=file=>`${web.replaceAll('\\','/')}/${file}`;
await fs.writeFile(entry,`
import React from 'react';import {createRoot} from 'react-dom/client';
import {usePathname,useSearchParams} from 'next/navigation';
import {PrimaryDashboardClient} from '${from('components/primary/PrimaryDashboardClient')}';
import {SecondaryHome} from '${from('components/secondary/SecondaryHome')}';
import {SecondaryPracticeLayout} from '${from('components/secondary/learn/SecondaryPracticeLayout')}';
import {SecondaryChrome} from '${from('components/secondary/SecondaryChrome')}';
import {StudentLayoutClient} from '${from('components/kid-ui/StudentLayoutClient')}';
import {PrimaryPlayerExperience} from '${from('components/primary/PrimaryPlayerExperience')}';
import {StudentHomeworkAutoRefresh} from '${from('components/classroom/StudentHomeworkAutoRefresh')}';
const params=new URLSearchParams(location.search),secondary=location.pathname.startsWith('/secondary');
const none=params.get('state')==='none',multiple=params.get('state')==='multiple',live=params.get('state')==='live'||multiple;
const tab={schedule:false,noticeboard:false,materials:false};
const classA={classId:'00000000-0000-4000-8000-000000000011',title:secondary?'Oak Class':'Maple Class',joinCode:'DEMO01',enrolledAt:'2026-12-01T00:00:00Z',studentTabs:tab,classKind:'regular'};
const classB={...classA,classId:'00000000-0000-4000-8000-000000000012',title:'Elm Class',joinCode:'DEMO02'};
const memberships=none?[]:multiple?[classA,classB]:[classA];
const liveSessions=live?[{classId:multiple?classB.classId:classA.classId,classTitle:multiple?classB.title:classA.title,runtime:params.get('runtime')==='beta'?'beta':undefined,sessionId:'vcs_DEMO01',joinCode:'DEMO01',sessionTitle:'Sample classroom',phase:'live',kind:'extra',classPhase:'live',occurrenceLabel:null,meetingSlotId:null,canEnterWaiting:false,canEnterLive:true,landingPath:'/beta-live/demo?invite=synthetic'}]:[];
const assignment={id:'00000000-0000-4000-8000-000000000021',classId:classA.classId,classTitle:classA.title,title:secondary?'The Group Chat Dilemma':'Mia’s Morning',instructions:'Read the story and answer.',dueAt:'2027-01-08T00:00:00Z',status:'assigned',completedAt:null,assignedAt:'2026-12-20T00:00:00Z',payload:{type:'external_note',body:'Read the story.'}};
const done={...assignment,id:'00000000-0000-4000-8000-000000000022',title:'Completed teacher work',completedAt:'2026-12-22T00:00:00Z'};
const assignments=none||params.get('work')==='empty'?[]:[assignment,done];
window.__fixtureStudent={id:'00000000-0000-4000-8000-000000000001',app_metadata:{role:'student'},user_metadata:{display_name:secondary?'Alex':'Leo',learning_band:secondary?'a2':'a1'}};
window.__fixtureCalls=[];
window.fetch=async(input,options={})=>{const url=typeof input==='string'?input:input.url;window.__fixtureCalls.push({url,method:options.method||'GET'});if(url.includes('/api/student/live-classes'))return Response.json({sessions:liveSessions});if(url.includes('/api/virtual-classroom/join'))return Response.json({sessionId:'vcs_DEMO01',joinCode:'DEMO01',roomId:'fixture-room',classId:liveSessions[0]?.classId,classLinkedNativeRealtime:true,userId:window.__fixtureStudent.id,displayName:window.__fixtureStudent.user_metadata.display_name,landing:'live'});return Response.json({});};
function App(){const pathname=usePathname(),search=useSearchParams();if(pathname==='/primary/learn/grade-4')return <StudentLayoutClient classMemberships={memberships}><h1>Synthetic Grade 4 learning page</h1></StudentLayoutClient>;if(pathname!=='/primary'&&pathname!=='/secondary')return <main data-fixture-route><h1>Local destination</h1><p>{pathname}</p></main>;
return <StudentLayoutClient classMemberships={memberships}><PrimaryPlayerExperience/><StudentHomeworkAutoRefresh/>{secondary?<SecondaryChrome><SecondaryPracticeLayout><SecondaryHome classMemberships={memberships} liveSessions={liveSessions} assignedHomework={assignments}/></SecondaryPracticeLayout></SecondaryChrome>:<PrimaryDashboardClient studentKey={window.__fixtureStudent.id} classMemberships={memberships} assignedHomework={assignments} liveSessions={liveSessions} initialNav={search.get('nav')} initialSetId={search.get('set')} />}</StudentLayoutClient>}
createRoot(document.getElementById('root')).render(<App/>);
`);
const stubNavigation=`import {useSyncExternalStore} from 'react';
for(const method of ['pushState','replaceState']){const original=history[method].bind(history);history[method]=(...args)=>{original(...args);dispatchEvent(new PopStateEvent('popstate'))}}
const subscribe=f=>{addEventListener('popstate',f);return()=>removeEventListener('popstate',f)};
export function usePathname(){return useSyncExternalStore(subscribe,()=>location.pathname)}
export function useSearchParams(){return new URLSearchParams(useSyncExternalStore(subscribe,()=>location.search))}
export function useRouter(){return {push:u=>history.pushState(null,'',u),replace:u=>history.replaceState(null,'',u),refresh(){},back(){history.back()},prefetch(){}}}export function redirect(){}export function notFound(){}`;
const stubClient=`export function createClient(){const user=window.__fixtureStudent;const query={select(){return this},eq(){return this},maybeSingle:async()=>({data:null,error:null}),then(f){return Promise.resolve({data:[],error:null}).then(f)}};return {auth:{getUser:async()=>({data:{user},error:null}),getSession:async()=>({data:{session:{user}}}),onAuthStateChange:(callback)=>{queueMicrotask(()=>callback('INITIAL_SESSION',{user}));return {data:{subscription:{unsubscribe(){}}}}}},rpc:async()=>({data:[],error:null}),from:()=>query,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}}}`;
const result=await build({entryPoints:[entry],outdir:out,entryNames:'fixture',bundle:true,format:'esm',jsx:'automatic',metafile:true,nodePaths:[path.join(web,'node_modules')],tsconfig:path.join(web,'tsconfig.json'),define:{'process.env.NODE_ENV':'"development"'},loader:{'.woff2':'empty','.png':'dataurl','.mp3':'empty'},plugins:[{name:'synthetic-only',setup(b){
  b.onResolve({filter:/^server-only$/},()=>({path:'empty',namespace:'fixture'}));
  b.onResolve({filter:/^next\/(?:link|navigation|image|dynamic)$/},args=>({path:args.path.split('/')[1],namespace:'fixture'}));
  b.onResolve({filter:/^@\/lib\/supabase\/(?:client|browser)$/},()=>({path:'supabase',namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},({path:name})=>({loader:'jsx',resolveDir:web,contents:name==='empty'?'export {}':name==='navigation'?stubNavigation:name==='supabase'?stubClient:name==='image'?`import React from 'react';export default function Image({fill,unoptimized,priority,sizes,...props}){return <img {...props} style={fill?{...props.style,width:'100%',height:'100%'}:props.style}/>} `:name==='dynamic'?`import React,{lazy,Suspense} from 'react';export default function dynamic(load){const View=lazy(()=>load().then(m=>({default:m.default||m})));return function Dynamic(p){return <Suspense fallback={<p>Opening.</p>}><View {...p}/></Suspense>}}`:`import React from 'react';export default function Link({children,prefetch,scroll,replace,href,...props}){return <a {...props} href={href} onClick={e=>{props.onClick?.(e);if(!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&props.target!=='_blank'&&new URL(href,location.href).origin===location.origin){e.preventDefault();history[replace?'replaceState':'pushState'](null,'',href)}}}>{children}</a>}` }));
  b.onLoad({filter:/[\\/]lib[\\/]actions[\\/].*\.ts$/},async({path:file})=>{const source=ts.createSourceFile(file,await fs.readFile(file,'utf8'),ts.ScriptTarget.Latest,true),names=[];for(const node of source.statements)if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){if(ts.isFunctionDeclaration(node)&&node.name)names.push(node.name.text);if(ts.isVariableStatement(node))for(const decl of node.declarationList.declarations)if(ts.isIdentifier(decl.name))names.push(decl.name.text)}return {loader:'js',contents:names.map(name=>`export const ${name}=async()=>({ok:false,error:'Synthetic fixture only'});`).join('\n')}});
}}],logLevel:'warning'});
const css=await postcss([tailwind({base:web})]).process((await fs.readFile(path.join(web,'app/globals.css'),'utf8'))+' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif} button,input,select,a{touch-action:manipulation}',{from:path.join(out,'utilities.css')});
await fs.writeFile(path.join(out,'utilities.css'),css.css);
await fs.writeFile(path.join(out,'index.html'),`<!doctype html><html class="h-full"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Student home · synthetic QA</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script>window.process={env:{NODE_ENV:'development'}};</script><script type="module" src="/fixture.js"></script></body></html>`);
console.log(`Built ${Object.keys(result.metafile.inputs).length} modules for local student home.`);
if(!process.argv.includes('--build-only'))http.createServer(async(req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;let file=path.join(out,'index.html');if(['/fixture.js','/fixture.css','/utilities.css'].includes(pathname))file=path.join(out,pathname.slice(1));if(pathname.startsWith('/teacher-resources/'))file=path.join(web,'public','teacher-resources',path.basename(pathname));res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.webp')?'image/webp':'text/html');res.setHeader('Content-Security-Policy',"connect-src 'self'; frame-src 'none'");try{res.end(await fs.readFile(file))}catch{res.statusCode=404;res.end('Not found')}}).listen(Number(process.env.PORT||4394),'127.0.0.1',()=>console.log('Local fixture at http://127.0.0.1:'+Number(process.env.PORT||4394)));
