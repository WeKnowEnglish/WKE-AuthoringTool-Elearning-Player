// Local synthetic UI preview. No credentials, hosted records, or application API writes.
// Run from web: node scripts/preview-teacher-workspace.mjs
import { build } from "esbuild";
import ts from "typescript";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const web = path.resolve(import.meta.dirname, "..");
const out = path.resolve(web, "../output/teacher-workspace-qa");
await fs.mkdir(out, { recursive: true });
const entry = path.join(out, "fixture.tsx");
await fs.writeFile(entry, `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {usePathname,useSearchParams} from 'next/navigation';
import {TeacherSecureShell} from '${web.replaceAll("\\", "/")}/components/teacher/TeacherSecureShell';
import {TeacherClassesWorkspace} from '${web.replaceAll("\\", "/")}/components/teacher/TeacherClassesWorkspace';
import {TeachingDesk} from '${web.replaceAll("\\", "/")}/components/teacher/workspace/TeachingDesk';
import {ClassWorkflowIndex} from '${web.replaceAll("\\", "/")}/components/teacher/workspace/ClassWorkflowIndex';
import {TeacherClassHubClient} from '${web.replaceAll("\\", "/")}/components/teacher/class-hub/TeacherClassHubClient';
import {AdminSubnav} from '${web.replaceAll("\\", "/")}/components/teacher/admin/AdminSubnav';
import {StartBetaLive} from '${web.replaceAll("\\", "/")}/components/beta-live/StartBetaLive';
import {TeacherPageHeader,TeacherPanel} from '${web.replaceAll("\\", "/")}/components/teacher/workspace/TeacherWorkspaceUI';
const q=new URLSearchParams(location.search), role=q.get('role')||'beta';
const cls={id:'synthetic-class',title:q.get('deskFuture')==='1'?'Evening English':'English Explorers',join_code:'DEMO01',archived_at:q.get('archived')==='1'?'2026-12-27T00:00:00Z':null,enrollmentCount:3,class_kind:q.get('trial')==='1'?'trial':'regular'};
const now='2026-12-27T00:00:00Z';
const lesson={id:'synthetic-lesson',classId:cls.id,teacherId:'synthetic-teacher',title:'At the market',status:'ready',objective:'Ask for items and prices.',durationMinutes:25,targetLanguage:'How much is it?',successCheck:'Learners ask and answer a price question.',notes:'',publishedAt:null,createdAt:now,updatedAt:now,steps:[{id:'step1',position:0,kind:'custom',title:'Market role-play',phase:'communicative_practice',durationMinutes:10,teacherAction:'Model a price question.',studentAction:'Practise with a partner.',config:{materialNote:'Use classroom objects.'}}]};
const withCourse=q.get('course')==='1';
const demoMaps=[{id:'demo-course',title:'Everyday English',revision:2,archived:false,units:[{id:'unit-a',title:'At the market',lessons:[{id:'map-lesson-a',title:'At the market',durationMinutes:25,resourceCount:2,materials:[{id:"ref-one",kind:"activity",sourceId:"sample-a",title:"Picture quiz"},{id:"ref-two",kind:"vocabulary_list",sourceId:"sample-b",title:"Market words"}],objective:'Ask for prices and respond.'},{id:'map-lesson-b',title:'Make a shopping list',durationMinutes:30,resourceCount:3,materials:[{id:"ref-three",kind:"activity",sourceId:"sample-c",title:"Shopping role-play"},{id:"ref-four",kind:"vocabulary_list",sourceId:"sample-d",title:"Food vocabulary"},{id:"ref-five",kind:"activity",sourceId:"sample-e",title:"Shopping quiz"}],objective:'Choose and describe items for a meal.'}]},{id:'unit-b',title:'Around town',lessons:[{id:'map-lesson-c',title:'Give directions',durationMinutes:40,resourceCount:1,objective:'Give clear directions to a place.'}]}]}];
if(withCourse) lesson.courseProvenance={mapId:'demo-course',mapTitle:'Everyday English',revision:1,plannedLessonId:'map-lesson-a',importedAt:now,resources:[]};
window.__fixtureCourses=demoMaps;
window.__fixtureQuickSave=async input=>{const current=demoMaps.find(m=>m.id===input.id);if(input.createTitle){const created={id:input.id,title:input.createTitle,revision:1,archived:false,units:[]};demoMaps.push(created);window.__fixtureCalls.push({method:'COURSE_SAVE',body:input});return {ok:true,course:created}}
if(!current||current.revision!==input.expectedRevision)return {ok:false,error:'This course was updated elsewhere. Reload before editing.'};
const course=structuredClone(current),e=input.edit,unit=course.units.find(u=>u.id===e.unitId),planned=unit?.lessons.find(l=>l.id===e.plannedId);
if(e.kind==='rename_course')course.title=e.title;
if(e.kind==='add_unit')course.units.push({id:e.unitId,title:e.title,lessons:[]});
if(e.kind==='rename_unit')unit.title=e.title;
if(e.kind==='add_lesson')unit.lessons.push({id:e.plannedId,title:e.title,durationMinutes:e.minutes,resourceCount:0,materials:[],objective:''});
if(e.kind==='edit_lesson'){planned.title=e.title;planned.durationMinutes=e.minutes;}
if(e.kind==='attach'){planned.materials??=[];planned.materials.push({id:e.resourceId,kind:e.resourceKind,sourceId:e.sourceId,title:'Market picture quiz'});planned.resourceCount=planned.materials.length;}
if(e.kind==='remove_material'){planned.materials=planned.materials.filter(r=>r.id!==e.resourceId);planned.resourceCount=planned.materials.length;}
course.revision++;Object.assign(current,course);window.__fixtureCalls.push({method:'COURSE_SAVE',body:input});return {ok:true,course}};
window.__fixtureQuickMaterials=async()=>({ok:true,materials:[{kind:'activity',sourceId:'20000000-0000-4000-8000-000000000002',title:'Market picture quiz'}]});
const demoActivity={id:'20000000-0000-4000-8000-000000000002',title:'Market picture quiz',format:'mcq',playPath:'/pilots/games-mc-quiz?activity=20000000-0000-4000-8000-000000000002'};
window.__fixturePrepare=async input=>{const planned=demoMaps.flatMap(m=>m.units).flatMap(u=>u.lessons).find(l=>l.id===input.plannedLessonId);if(!planned)return {ok:false,error:'Not found'};const copy={...lesson,id:'imported-'+planned.id,title:planned.title,objective:planned.objective,status:'draft',steps:[],courseProvenance:{mapId:'demo-course',mapTitle:'Everyday English',revision:2,plannedLessonId:planned.id,importedAt:now,resources:[]}};window.__fixtureCalls.push({method:'IMPORT',body:input});return {ok:true,lessonId:copy.id,href:'/teacher/classes/synthetic-class?tab=lesson&lessonId='+copy.id,lesson:copy}};
const roster=(q.get('empty')==='1'?[]:q.get('deskFuture')==='1'?['Alex']:['Alex','Sam','Jamie']).map((name,i)=>({studentId:'synthetic-'+i,username:'demo'+i,displayName:name,learningBand:'a1',enrolledAt:now}));
const homework={id:'synthetic-homework',classId:cls.id,teacherId:'synthetic-teacher',title:'Practice at the market',instructions:'Read your notes.',dueAt:null,status:'draft',payload:{type:'external_note',body:'Draw three items.'},assignedAt:null,createdAt:now,updatedAt:now,targetStudentIds:null};

const workFixture=q.get('workFixture')==='1';
const quizPayload={type:'pack_quiz',quizId:'synthetic-quiz',quizTitle:'Market vocabulary',questionCount:5,questions:[]};
const assignedWork={...homework,id:'synthetic-assigned',title:'Market vocabulary quiz',status:'assigned',payload:quizPayload,dueAt:'2027-01-08T12:00:00Z',assignedAt:now};
const secondWork={...homework,id:'synthetic-assigned2',title:'Describe your shopping list',status:'assigned',payload:{type:'writing_prompt',prompt:'Describe your shopping list',minWords:20},targetStudentIds:roster.slice(0,2).map(s=>s.studentId),assignedAt:now};
const closedWork={...assignedWork,id:'synthetic-closed',title:'Last week’s word quiz',status:'closed'};
const workItems=workFixture?[assignedWork,secondWork,homework,closedWork]:[homework];
const workCompletions=workFixture&&roster.length?[{homeworkId:assignedWork.id,studentId:roster[0].studentId,finishedAt:now,questionsTotal:5}]:[];
window.__syntheticWork={items:[...workItems],calls:[]};
window.__syntheticWorkAction=async(name,value)=>{
  const store=window.__syntheticWork;store.calls.push({name,value});
  if(!workFixture)return {ok:false,error:'Local fixture: changes are not saved.'};
  if(name==='createClassHomework'){const item={...homework,id:'synthetic-created',title:value.title};store.items.push(item);return {ok:true,homework:item};}
  if(name==='saveClassHomework'){const old=store.items.find(item=>item.id===value.homeworkId);const item={...old,...value,payload:value.payload||old.payload};store.items=store.items.map(row=>row.id===item.id?item:row);return {ok:true,homework:item};}
  if(name==='deleteClassHomework'){store.items=store.items.filter(row=>row.id!==value);return {ok:true};}
  return {ok:false,error:'Local fixture only.'};
};

const props={classId:cls.id,title:cls.title,joinCode:cls.join_code,archived:Boolean(cls.archived_at),teacherTier:role==='plus'||role==='admin'?'plus':'light',betaMode:role==='beta',studentCount:roster.length,pendingSentenceTotal:0,activeSession:null,roster,masteryByStudentId:{},pendingSentencesByStudentId:{},wordPacks:[],whiteboardHistory:[],vcSessionHistory:[],lessons:[lesson],coursePlanning:withCourse?{maps:demoMaps,mapsFailed:false,meeting:role==="beta"?null:{id:"demo-meeting",classId:cls.id,startsAt:"2027-01-02T09:00:00Z",timezone:"America/Los_Angeles",kind:"weekly"},schedule:role==="beta"?"restricted":"loaded",activeLessonId:null}:undefined,studioActivities:withCourse?[demoActivity]:[],homeworkTrackDrafts:[],vocabularyLists:[],liveGameSets:[],homework:workItems,homeworkCompletions:workCompletions,classPosts:[],meetingSlots:[],scheduleGroupingBoard:{preferenceCollectionOpen:false,windows:[],preferences:[],firstChoiceCounts:{}},packQuizzes:workFixture?[{id:"synthetic-quiz",title:"Market vocabulary",questionCount:5,packId:null}]:[],packFlashcardSets:[],spaceItems:[],studentTabSettings:{schedule:false,noticeboard:false,materials:false},classKind:cls.class_kind,trialDiscovery:null,liveAction:role==='beta'&&!cls.archived_at?<StartBetaLive classId={cls.id} compact/>:undefined};
const initialState=q.get('state')||'none';
const baseState={phase:'none',kind:null,occurrenceStartsAt:null,occurrenceEndsAt:null,occurrenceLabel:null,meetingSlotId:null,sessionId:null,joinCode:null,sessionTitle:null,classPhase:null,canStudentEnterWaiting:false,canStudentEnterLive:false,canTeacherOpenEarly:false,canTeacherJoinVideo:false,canTeacherStartNow:false,autoLiveAt:null,waitingOpensAt:null};
const scheduled={kind:'scheduled',occurrenceLabel:'Monday · 9:00 AM',occurrenceStartsAt:now,waitingOpensAt:now,autoLiveAt:now};
const room={sessionId:'vcs_synthetic',joinCode:'TEMP01',sessionTitle:'Synthetic classroom',canTeacherJoinVideo:true};
let state={...baseState};
if(initialState==='early'||initialState==='too-early') state={...state,...scheduled,phase:'idle',canTeacherStartNow:initialState==='early',canTeacherOpenEarly:initialState==='early'};
if(initialState==='prep') state={...state,...scheduled,...room,phase:'idle',classPhase:'prep',canTeacherOpenEarly:true,canTeacherStartNow:true};
if(initialState==='waiting') state={...state,...scheduled,...room,phase:'waiting',classPhase:'waiting',canStudentEnterWaiting:true,canTeacherStartNow:true};
if(initialState==='live'||initialState==='temporary') state={...state,...room,kind:initialState==='temporary'?'extra':'scheduled',phase:'live',classPhase:'live',canStudentEnterLive:true};
if(initialState==='beta-mapped') state={...state,...room,sessionId:'20000000-0000-4000-8000-000000000001',joinCode:null,kind:'extra',phase:'live',classPhase:'live',canStudentEnterLive:true};
window.__fixtureCalls=[]; let stateReads=0;
window.fetch=async(input,options={})=>{
  const path=String(input); const body=options.body?JSON.parse(options.body):null; window.__fixtureCalls.push({path,method:options.method||'GET',body});
  const result=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
  if(path.endsWith('/live-state')){stateReads++;if(initialState==='race'&&stateReads>1)state={...state,...room,kind:'extra',phase:'live',classPhase:'live',canStudentEnterLive:true};return initialState==='error'?result({error:'Synthetic status check failed'},503):result(state)}
  if(path.endsWith('/host')){
    if(initialState==='error')return result({error:'Synthetic status check failed'},503);
    state={...state,...room,phase:body.mode==='early'?'idle':'live',classPhase:body.mode==='early'?'prep':'live',kind:body.mode==='extra'?'extra':'scheduled',canStudentEnterLive:body.mode!=='early'};
    return result({sessionId:state.sessionId,joinCode:state.joinCode,roomId:'synthetic-media',userId:'synthetic-teacher',classId:cls.id,classLessonId:body.classLessonId,classPhase:state.classPhase});
  }
  if(path.endsWith('/restore'))return result({sessionId:state.sessionId,joinCode:state.joinCode,roomId:'synthetic-media',userId:'synthetic-teacher',classId:cls.id});
  if(path==='/api/beta-live')return result({session:{id:'20000000-0000-4000-8000-000000000001'}});
  return result({error:'Local fixture: no hosted API access.'},403);
};
function FixtureApp(){const pathname=usePathname();const query=useSearchParams();const isDetail=pathname.includes('synthetic-class');const deskClasses=q.get('noClasses')==='1'?[]:[{...cls,enrollmentCount:roster.length}];const deskMeetings=role==='beta'||q.get('schedule')==='none'||q.get('schedule')==='error'||cls.archived_at||!deskClasses.length?[]:[{id:'synthetic-meeting',classId:cls.id,startsAt:q.get('deskFuture')==='1'?'2026-12-29T12:00:00Z':'2027-01-02T09:00:00Z',timezone:q.get('deskFuture')==='1'?'Asia/Ho_Chi_Minh':'America/Los_Angeles',kind:'weekly'}];return <TeacherSecureShell userEmail="synthetic@example.invalid" teacherTier={props.teacherTier} teacherBeta={role==='beta'} isAdmin={role==='admin'}>
{pathname.includes('/admin')?<><TeacherPageHeader title="Admin" description="Manage access, communications and platform health."/><AdminSubnav active="hub"/><TeacherPanel><h2>Local synthetic admin preview</h2><p>No account or learner data is loaded.</p></TeacherPanel></>:pathname==='/teacher'||pathname==='/teacher/beta'?<TeachingDesk classes={deskClasses} classesFailed={q.get('classesFailed')==='1'} homework={q.get('noWork')==='1'||!deskClasses.length||cls.archived_at?[]:[{id:homework.id,classId:cls.id,title:homework.title,status:'draft',responses:0}]} hasAssignedWork={false} workFailed={q.get('workFailed')==='1'} schedule={role==='beta'?'restricted':q.get('schedule')==='error'?'unavailable':'loaded'} meetings={deskMeetings} selectedId={deskClasses.length&&!cls.archived_at?query.get('classId')||cls.id:null} beta={role==='beta'} canHost={role==='plus'||role==='admin'} readyLessons={q.get('deskFuture')==='1'?[]:[lesson]} lessonsFailed={false} activeSession={null}/>:pathname==='/teacher/plan'||pathname==='/teacher/students'?<ClassWorkflowIndex mode={pathname==='/teacher/plan'?'plan':'students'} classes={deskClasses} failed={false} beta={role==='beta'}/>:isDetail?<TeacherClassHubClient {...props}/>:<TeacherClassesWorkspace classes={[cls]}/>}</TeacherSecureShell>}
createRoot(document.getElementById('root')).render(<FixtureApp/>);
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
      name === "link" ? `import React from 'react'; export function useLinkStatus(){return {pending:false}} export default function Link({children,prefetch,scroll,replace,href,...props}){const url=new URL(href,location.href);if(url.origin===location.origin&&(url.pathname==='/teacher'||url.pathname.startsWith('/teacher/'))){for(const key of ['role','state','archived','trial','empty','noClasses','schedule','noWork','classesFailed','workFailed','workFixture','course']){const value=new URLSearchParams(location.search).get(key);if(value&&!url.searchParams.has(key))url.searchParams.set(key,value)}}const onClick=event=>{props.onClick?.(event);if(!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&props.target!=='_blank'&&url.origin===location.origin&&(url.pathname===location.pathname||(['/teacher','/teacher/beta','/teacher/plan','/teacher/students','/teacher/classes','/teacher/classes/synthetic-class'].includes(url.pathname)&&['/teacher','/teacher/beta','/teacher/plan','/teacher/students','/teacher/classes','/teacher/classes/synthetic-class'].includes(location.pathname)))){event.preventDefault();history[replace?'replaceState':'pushState'](null,'',url)}};return <a {...props} href={url.origin===location.origin?url.pathname+url.search+url.hash:url.href} onClick={onClick}>{children}</a>}` :
      name === "toolkit" ? `export function TeacherToolkitFloat(){return null}` :
      `import {useSyncExternalStore} from 'react';
      for(const method of ['pushState','replaceState']){const original=history[method].bind(history);history[method]=(...args)=>{original(...args);dispatchEvent(new PopStateEvent('popstate'))}}
      const subscribe=f=>{addEventListener('popstate',f);return()=>removeEventListener('popstate',f)};
      export function usePathname(){return useSyncExternalStore(subscribe,()=>location.pathname)}
      export function useSearchParams(){return new URLSearchParams(useSyncExternalStore(subscribe,()=>location.search))}
      function go(u,method){const url=new URL(u,location.href);for(const key of ['role','state','archived','trial','empty','noClasses','schedule','noWork','classesFailed','workFailed','workFixture','course']){const value=new URLSearchParams(location.search).get(key);if(value&&!url.searchParams.has(key))url.searchParams.set(key,value)}if(url.pathname===location.pathname)history[method](null,'',url);else location.assign(url)}
      export function useRouter(){return {push:u=>go(u,'pushState'),replace:u=>go(u,'replaceState'),refresh:()=>{}}} export function redirect(){} export function notFound(){}`    }));
    b.onLoad({ filter: /[\\/]lib[\\/]actions[\\/].*\.ts$/ }, async ({ path: file }) => {
      const source=ts.createSourceFile(file, await fs.readFile(file,"utf8"), ts.ScriptTarget.Latest, true);
      const names=[];
      for(const node of source.statements) if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)) {
        if(ts.isFunctionDeclaration(node)&&node.name) names.push(node.name.text);
        if(ts.isVariableStatement(node)) for(const d of node.declarationList.declarations) if(ts.isIdentifier(d.name)) names.push(d.name.text);
      }
      return {loader:'js', contents:names.map(name=>name==="createLessonFromCourseMap"?`export const ${name}=async input=>window.__fixturePrepare(input);`:name==="saveQuickCourse"?`export const ${name}=async input=>window.__fixtureQuickSave(input);`:name==="findQuickCourseMaterials"?`export const ${name}=async input=>window.__fixtureQuickMaterials(input);`:`export const ${name}=async(...args)=>["createClassHomework","saveClassHomework","deleteClassHomework"].includes(${JSON.stringify(name)})?window.__syntheticWorkAction(${JSON.stringify(name)},args[0]):({ok:false,error:'Local fixture: changes are not saved.'});`).join('\n')};
    });
    b.onLoad({ filter: /[\\/]lib[\\/]supabase[\\/]browser\.ts$/ }, () => ({loader:'js',contents:`export function createClient(){return {auth:{getSession:async()=>({data:{session:null}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}}}` }));
  } }], logLevel: "warning", metafile: true,
});
// Tailwind scans only checked-in component code, never .env or hosted data.
const css = await postcss([tailwind({ base: web })]).process(
  (await fs.readFile(path.join(web, "app/globals.css"), "utf8")) + ' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif} button,a,summary,input,select{touch-action:manipulation}',
  { from: path.join(out,"utilities.css") },
);
await fs.writeFile(path.join(out,"utilities.css"),css.css);
await fs.writeFile(path.join(out,"index.html"),`<!doctype html><html class="h-full"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teacher workspace — local synthetic preview</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body class="min-h-full"><div id="root"></div><script>window.process={env:{NODE_ENV:"development"}};</script><script type="module" src="/fixture.js"></script></body></html>`);
console.log(`Built ${Object.keys(result.metafile.inputs).length} local modules. Server actions are fixture stubs; toolkit is omitted.`);
if (!process.argv.includes("--build-only")) http.createServer(async(req,res)=>{
  const pathname=new URL(req.url,"http://127.0.0.1").pathname;
  const file=["/fixture.js","/fixture.css","/utilities.css"].includes(pathname)?pathname.slice(1):"index.html";
  res.setHeader("Content-Type",file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
  res.setHeader("Content-Security-Policy","connect-src 'self'; frame-src 'none'");
  try{res.end(await fs.readFile(path.join(out,file)))}catch{res.statusCode=404;res.end('Not found')}
}).listen(Number(process.env.PORT || 4319),"127.0.0.1",()=>console.log("Local preview: http://127.0.0.1:"+(process.env.PORT || 4319)+"/teacher/classes?role=beta"));
