/* Local fixture exercising the actual Primary/Secondary homework route functions
 * and shared inbox/class components. Data and mutation boundaries are synthetic. */
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import ts from "typescript";
const web=path.resolve(import.meta.dirname,".."), slash=web.replaceAll("\\","/");
const out=path.resolve(web,"../output/homework-reliability-qa");await fs.mkdir(out,{recursive:true});const entry=path.join(out,"fixture.tsx");
await fs.writeFile(entry,`
import {createSamplePictureClozeDocument} from '${slash}/lib/picture-cloze/sample';
import {createSampleVerbTableDocument} from '${slash}/lib/verb-table/sample';
import {createSampleSentenceColumnsDocument} from '${slash}/lib/sentence-columns/sample';
import {createSampleWordAnnotationDocument} from '${slash}/lib/word-annotation/sample';
import {createSamplePictureWritingDocument} from '${slash}/lib/picture-writing/sample';
import {createSampleQuestionWritingDocument} from '${slash}/lib/question-writing/sample';
import {createSampleDefinitionMatchDocument} from '${slash}/lib/definition-match/sample';
import {createSampleClozeChoiceDocument} from '${slash}/lib/cloze-choice/sample';
import {createSampleClozeOpenDocument} from '${slash}/lib/cloze-open/sample';
import {createSampleReadAndAnswerDocument} from '${slash}/lib/read-and-answer/sample';
import {createSamplePictureStoryDocument} from '${slash}/lib/picture-story/sample';
import studioFill from '${slash}/content/pilots/games-fill-blanks/bakery-fill-blanks.json';
import React from 'react';import {createRoot} from 'react-dom/client';
import PrimaryHomeworkPage from '${slash}/app/(student)/primary/homework/[homeworkId]/page';
import SecondaryHomeworkPage from '${slash}/app/(student)/secondary/homework/[homeworkId]/page';
import HomeworkRouterPage from '${slash}/app/(student)/homework/[homeworkId]/page';
import {TodaysLearningAssignments} from '${slash}/components/primary/TodaysLearningAssignments';
import {ClassroomHomeworkSideCard} from '${slash}/components/classroom/ClassroomHomeworkSideCard';
import {PrimaryChrome} from '${slash}/components/primary/PrimaryChrome';
import {HOMEWORK_TEMPLATE_ONE} from '${slash}/lib/homework-templates/homework-template-one';
import {SECONDARY_HOMEWORK_ONE} from '${slash}/lib/homework-templates/secondary-homework-one';
import {PRIMARY_A2_ASSESSMENT_PILOT} from '${slash}/lib/assessment';
import {SecondaryChrome} from '${slash}/components/secondary/SecondaryChrome';
const q=new URLSearchParams(location.search),band=q.get('band')||'a1',role=q.get('role')||'student',studentId=q.get('student')||'synthetic-student';
const makeQuestion=(id,question,label,others,image)=>({id,wordId:id,format:'multiple_choice',mode:'word_for_meaning_en',payload:{type:'interaction',subtype:'mc_quiz',question,image_url:image,options:[{id:'right',label},...others.map((label,i)=>({id:'wrong'+i,label}))],correct_option_id:'right',shuffle_options:false}});
const questions=[makeQuestion('q1','What is on the desk?','A notebook',['A bicycle','A train'],'/teacher-resources/school.webp'),makeQuestion('q2','Which word names a school object?','Pencil',['Ocean','Mountain'])];
const base={classId:'synthetic-class',classTitle:'English Explorers',instructions:'',dueAt:'2027-01-02T12:00:00Z',status:'assigned',assignedAt:'2026-12-28T12:00:00Z',completedAt:null};
const quiz={...base,id:'quiz',title:'School Things',payload:{type:'pack_quiz',quizId:'fixture-quiz',quizTitle:'School Things',questionCount:questions.length,questions}};
const writing={...base,id:'writing',title:'My school day',dueAt:'2027-01-03T12:00:00Z',payload:{type:'writing_prompt',prompt:'Write two sentences about school.',minWords:2}};
const more=[1,2,3,4].map(n=>({...base,id:'note-'+n,title:'Reading note '+n,dueAt:null,payload:{type:'external_note',body:'Read a page of your book.'}}));
const completed={...base,id:'done',title:'Yesterday’s words',completedAt:'2026-12-27T12:00:00Z',payload:{type:'pack_quiz',quizId:'done-quiz',quizTitle:'Yesterday’s words',questionCount:2,questions}};
const closed={...base,id:'closed',title:'Last week’s work',status:'closed',payload:{type:'external_note',body:'Review your class notes.'}};
const collectionParts=[
 {schemaVersion:1,id:'write-part',kind:'free_response',title:'Write about your day',instructions:'Write one sentence.',required:true,prompts:[{id:'response',prompt:'What did you do today?',minWords:1,maxPoints:2}]},
 {schemaVersion:1,id:'choice-part',kind:'multiple_choice',title:'Pick the answer',instructions:'Choose one.',required:true,questions:[{id:'choice',prompt:'Which is a fruit?',options:[{id:'apple',text:'Apple'},{id:'book',text:'Book'}],correctOptionId:'apple'}]}
];
const level=band==='a2'?'secondary':'primary';
const collectionFreeze={version:1,trackId:'fixture-track',title:'Practice writing and vocabulary',topic:'Reading',description:'',coverImageUrl:null,instructions:'Read carefully.',support:{learnerMessage:'',vocabularySupport:'',readDirectionsAloud:false},design:{theme:'teal',contentWidth:'focused',progressStyle:'labels'},level,originTemplateId:level==='primary'?'homework-template-one':'secondary-homework-template-one',estimatedMinutes:2,parts:collectionParts.map((part,i)=>({id:part.id,order:i+1,label:part.title,kind:part.kind,sectionId:part.id})),collectionDocument:{version:1,parts:collectionParts}};
const collection={...base,id:'collection',title:collectionFreeze.title,payload:{type:'graded_track',title:collectionFreeze.title,sectionCount:2,level,originTemplateId:collectionFreeze.originTemplateId,document:collectionFreeze,frozenAt:'2026-12-28T12:00:00Z'}};
const fixtureKey='wke-fixture-collection:'+studentId+':';
const templateKey='wke-fixture-template:'+studentId+':';
const template={...base,id:'template-writing',title:'Template writing recovery',payload:{type:'homework_template',templateId:'homework-template-one',title:'Template writing recovery',sectionCount:6,document:HOMEWORK_TEMPLATE_ONE,frozenAt:'2026-12-28T12:00:00Z'}};
const writingSection=HOMEWORK_TEMPLATE_ONE.sections.find(p=>p.id==='picture-writing');
const mixedFreeze={...collectionFreeze,level:'primary',originTemplateId:'homework-template-one',trackId:'mixed-track',title:'Mixed homework',parts:[{id:'template-writing-part',order:1,label:'Picture writing',kind:'picture_writing',sectionId:writingSection.id},{id:'write-part',order:2,label:'Write about your day',kind:'free_response',sectionId:'write-part'}],primaryDocument:{...HOMEWORK_TEMPLATE_ONE,sections:[writingSection]},collectionDocument:{version:1,parts:[collectionParts[0]]}};
const mixed={...base,id:'mixed',title:mixedFreeze.title,payload:{type:'graded_track',title:mixedFreeze.title,sectionCount:2,level:'primary',originTemplateId:mixedFreeze.originTemplateId,document:mixedFreeze,frozenAt:'2026-12-28T12:00:00Z'}};
if(studentId==='synthetic-student'&&!localStorage.getItem(templateKey+template.id)){const first=HOMEWORK_TEMPLATE_ONE.sections.slice(0,4);localStorage.setItem(templateKey+template.id,JSON.stringify({id:'fixture-template',homeworkId:template.id,studentId,status:'in_progress',content:{schemaVersion:1,parts:Object.fromEntries(first.map(part=>[part.id,{answers:{fixture:'server evidence'},correct:1,total:1}]))},submittedAt:null,updatedAt:'2026-12-28T12:00:01Z'}));}
const secondaryTemplate={...base,id:"secondary-template",title:"Secondary answer recovery",payload:{type:"homework_template",templateId:"secondary-homework-template-one",title:"Secondary answer recovery",sectionCount:5,document:SECONDARY_HOMEWORK_ONE,frozenAt:"2026-12-28T12:00:00Z"}};
const assessment={...base,id:"assessment",title:"A2 recovery",payload:{type:"primary_a2_assessment",definitionId:PRIMARY_A2_ASSESSMENT_PILOT.id,document:PRIMARY_A2_ASSESSMENT_PILOT,contentVersion:PRIMARY_A2_ASSESSMENT_PILOT.contentVersion,title:"A2 recovery",itemCount:20,frozenAt:"2026-12-28T12:00:00Z"}};
const secondaryInstances=[1,2].map((n)=>({id:'corrections-'+n,templatePartId:'past-corrections',order:n,label:'Corrections '+n,content:SECONDARY_HOMEWORK_ONE.corrections}));
const secondaryMixedFreeze={...collectionFreeze,level:'secondary',originTemplateId:'secondary-homework-template-one',trackId:'secondary-mixed',title:'Repeated Secondary parts',parts:[...secondaryInstances.map(p=>({id:p.id,order:p.order,label:p.label,kind:'free_response',sectionId:p.templatePartId})),{id:'write-part',order:3,label:'Write about your day',kind:'free_response',sectionId:'write-part'}],secondaryDocument:SECONDARY_HOMEWORK_ONE,secondaryParts:secondaryInstances,collectionDocument:{version:1,parts:[collectionParts[0]]}};
const secondaryMixed={...base,id:'secondary-mixed',title:secondaryMixedFreeze.title,payload:{type:'graded_track',title:secondaryMixedFreeze.title,sectionCount:3,level:'secondary',originTemplateId:secondaryMixedFreeze.originTemplateId,document:secondaryMixedFreeze,frozenAt:'2026-12-28T12:00:00Z'}};
const legacy=[{...base,id:'legacy-picture_cloze',title:'Legacy picture_cloze',payload:{type:'picture_cloze',title:'Legacy picture_cloze',document:createSamplePictureClozeDocument()}},{...base,id:'legacy-verb_table',title:'Legacy verb_table',payload:{type:'verb_table',title:'Legacy verb_table',document:createSampleVerbTableDocument()}},{...base,id:'legacy-sentence_columns',title:'Legacy sentence_columns',payload:{type:'sentence_columns',title:'Legacy sentence_columns',document:createSampleSentenceColumnsDocument()}},{...base,id:'legacy-word_annotation',title:'Legacy word_annotation',payload:{type:'word_annotation',title:'Legacy word_annotation',document:createSampleWordAnnotationDocument()}},{...base,id:'legacy-picture_writing',title:'Legacy picture_writing',payload:{type:'picture_writing',title:'Legacy picture_writing',document:createSamplePictureWritingDocument()}},{...base,id:'legacy-question_writing',title:'Legacy question_writing',payload:{type:'question_writing',title:'Legacy question_writing',document:createSampleQuestionWritingDocument()}},{...base,id:'legacy-definition_match',title:'Legacy definition_match',payload:{type:'definition_match',title:'Legacy definition_match',document:createSampleDefinitionMatchDocument()}},{...base,id:'legacy-cloze_choice',title:'Legacy cloze_choice',payload:{type:'cloze_choice',title:'Legacy cloze_choice',document:createSampleClozeChoiceDocument()}},{...base,id:'legacy-cloze_open',title:'Legacy cloze_open',payload:{type:'cloze_open',title:'Legacy cloze_open',document:createSampleClozeOpenDocument()}},{...base,id:'legacy-read_and_answer',title:'Legacy read_and_answer',payload:{type:'read_and_answer',title:'Legacy read_and_answer',document:createSampleReadAndAnswerDocument()}},{...base,id:'legacy-picture_story',title:'Legacy picture_story',payload:{type:'picture_story',title:'Legacy picture_story',document:createSamplePictureStoryDocument()}}];
const speakingPart={schemaVersion:1,id:'speaking-part',kind:'speaking_prompt',title:'A spoken answer',instructions:'Record one sentence.',required:true,prompt:'Describe your favourite place.',responseId:'speech',maxDurationSeconds:10,maxPoints:3};
const recordingFreeze={...collectionFreeze,title:'Speaking recovery',parts:[{id:speakingPart.id,order:1,label:speakingPart.title,kind:speakingPart.kind,sectionId:speakingPart.id},{id:'write-part',order:2,label:'Another activity',kind:'free_response',sectionId:'write-part'}],collectionDocument:{version:1,parts:[speakingPart,collectionParts[0]]}};
const recordingHomework={...base,id:'recording',title:'Speaking recovery',payload:{type:'graded_track',title:'Speaking recovery',sectionCount:1,level,originTemplateId:recordingFreeze.originTemplateId,document:recordingFreeze,frozenAt:'2026-12-29T00:00:00Z'}};
const studioHomework={...base,id:"studio-fill",title:"Studio fill recovery",payload:{type:"studio_activity",activityId:"fictional-studio",format:"fill_blanks",title:"Studio fill recovery",pack:studioFill}};
const authored=JSON.parse(localStorage.getItem('fixture-authoring')||'[]').filter(row=>row.status==='assigned'&&(row.targetStudentIds===null||row.targetStudentIds?.includes(studentId))).map(row=>({...row,classTitle:'Maple Class',completedAt:localStorage.getItem('wke-fixture-finished-'+row.id)||null}));
const work=[...authored,...legacy,recordingHomework,studioHomework,quiz,writing,collection,template,mixed,secondaryTemplate,assessment,secondaryMixed,...more,completed,closed].map(item=>({...item,completedAt:localStorage.getItem('wke-fixture-finished-'+item.id)||item.completedAt}));
window.__legacy=legacy;window.__template=HOMEWORK_TEMPLATE_ONE;window.__secondary=SECONDARY_HOMEWORK_ONE;window.__assessment=PRIMARY_A2_ASSESSMENT_PILOT;window.__work=work;window.__fixtureUser=role==='anonymous'?null:{id:studentId,app_metadata:{role},user_metadata:{learning_band:band}};
const fixtureTransport=window.fetch.bind(window);
window.__fixtureActions=[];window.__fixtureAction=async(name,args)=>{
 if(q.get('transport')==='1')await fixtureTransport('/fixture-transport',{method:'POST'});
 window.__fixtureActions.push({name,args});const input=args[0];
 if(name==='savePrimaryA2AssessmentAttempt'){
 const key='wke-fixture-assessment:'+studentId+':'+input.homeworkId;const prior=JSON.parse(localStorage.getItem(key)||'null');
 const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');
 if(fault==='reject-save')throw Error('Synthetic connection loss');
 if(prior?.status==='submitted')return {ok:true,attempt:prior};
 if((prior?.updatedAt??null)!==input.expectedUpdatedAt)return {ok:false,error:'Newer draft elsewhere'};
 const now=new Date().toISOString();const attempt={schemaVersion:1,attemptId:'fixture-assessment',definitionId:PRIMARY_A2_ASSESSMENT_PILOT.id,contentVersion:PRIMARY_A2_ASSESSMENT_PILOT.contentVersion,status:input.submit?'submitted':'in_progress',activePartId:input.activePartId,responses:input.responses,startedAt:prior?.startedAt??now,updatedAt:now,submittedAt:input.submit?now:null};
 localStorage.setItem(key,JSON.stringify(attempt));if(input.submit)localStorage.setItem(key+':commits',String(Number(localStorage.getItem(key+':commits')||0)+1));
 if(fault==='lost-submit')throw Error('Synthetic lost receipt');return {ok:true,attempt};
 }
 if(name==='saveHomeworkTemplatePart'){
 const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');if(fault==='reject-save')throw Error('Synthetic connection loss');
 const key=templateKey+input.homeworkId;const prior=JSON.parse(localStorage.getItem(key)||'null');const known=prior?.content.parts[input.partId]??null;
 if(JSON.stringify(known)!==JSON.stringify(input.expectedPart??null))return {ok:false,error:'This activity was saved elsewhere.'};
 const now=new Date().toISOString();const submission={id:'fixture-template',homeworkId:input.homeworkId,studentId,status:input.submit?'submitted':'in_progress',content:{schemaVersion:1,parts:{...(prior?.content.parts??{}),[input.partId]:input.snapshot}},submittedAt:input.submit?now:null,updatedAt:now};localStorage.setItem(key,JSON.stringify(submission));return {ok:true};
 }
 if(name==='saveHomeworkCollectionAttempt'){
 const key=fixtureKey+input.homeworkId;const existing=JSON.parse(localStorage.getItem(key)||'null');const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');
 if(fault==='reject-save')throw new Error('Synthetic connection loss');
 if(fault==='auth-save')return {ok:false,error:'Your sign-in has ended.',errorCode:'student_session_required',recovery:'sign_in',recoveryPath:'/login?portal=student&next=%2Fhomework%2Fcollection'};
 if(existing?.status==='submitted')return {ok:true,attempt:existing};
 if((existing?.updatedAt??null)!==input.expectedUpdatedAt)return {ok:false,staleDraft:true,error:'A newer draft was saved elsewhere. Reload this homework to recover your answers.'};
 const now=new Date().toISOString();const attempt={id:'fixture-attempt',homeworkId:input.homeworkId,studentId,status:input.submit?'submitted':'in_progress',content:{version:1,parts:Object.fromEntries((['mixed','secondary-mixed'].includes(input.homeworkId)?collectionParts.slice(0,1):collectionParts).map(p=>[p.id,{partId:p.id,kind:p.kind,gradingMode:p.kind==='free_response'?'teacher_review':'automatic',answers:input.responses[p.id]?.answers??{},answered:Object.keys(input.responses[p.id]?.answers??{}).length,itemCount:1,correct:null,maxScore:2}]))},autoScore:1,autoMaxScore:1,manualMaxScore:2,submittedAt:input.submit?now:null,updatedAt:now};
 localStorage.setItem(key,JSON.stringify(attempt));if(input.submit)localStorage.setItem(key+':commits',String(Number(localStorage.getItem(key+':commits')||0)+1));
 if(fault==='lost-submit')throw new Error('Synthetic response lost after commit');
 return {ok:true,attempt};
 }
 if(['saveHomeworkCollectionSpeakingRecording','saveHomeworkTemplateSpeakingRecording','saveAssessmentSpeakingRecording'].includes(name)){
 const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');
 if(fault==='reject-media'||!navigator.onLine)throw Error('Synthetic upload disconnected');
 if(fault==='delay-media')await new Promise(resolve=>setTimeout(resolve,500));
 const recording={id:'fictional-recording',partId:input.get('part_id'),responseId:input.get('response_id'),durationMs:Number(input.get('duration_ms')),url:'/synthetic-audio.webm'};
 localStorage.setItem("wke-fixture-recordings:"+studentId+":"+input.get("homework_id"),JSON.stringify([recording]));return {ok:true,recording};
 }
 if(/^record(?:Picture|Verb|Sentence|Word|Definition|Cloze|Read|Question|Studio)/.test(name)){
 const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');if(fault==='reject-completion'||!navigator.onLine)throw Error('Synthetic completion disconnected');
 const finishedAt=new Date().toISOString();localStorage.setItem('wke-fixture-finished-'+input.homeworkId,finishedAt);return {ok:true,finishedAt};
 }
 if(name.startsWith('recordPackQuizHomeworkCompletion')){const finishedAt=new Date().toISOString();localStorage.setItem('wke-fixture-finished-'+input.homeworkId,finishedAt);return {ok:true,finishedAt};}
 if(name==='saveHomeworkWritingSubmission'){const fault=sessionStorage.getItem('fixture-fault');sessionStorage.removeItem('fixture-fault');if(fault==='reject-save')throw Error('Synthetic connection loss');const key=authored.some(row=>row.id===input.homeworkId)?'wke-acceptance-writing:'+studentId+':'+input.homeworkId:'wke-fixture-writing';const current=JSON.parse(localStorage.getItem(key)||'null');if((current?.updatedAt??null)!==input.expectedUpdatedAt)return {ok:false,staleDraft:true,error:'A newer draft was saved elsewhere. Reload this homework to recover your writing.'};const now=new Date().toISOString();const submission={id:'writing-synthetic',homeworkId:input.homeworkId,studentId,text:input.text,status:input.submit?'submitted':'in_progress',updatedAt:now,submittedAt:input.submit?now:null};localStorage.setItem(key,JSON.stringify(submission));if(input.submit)localStorage.setItem('wke-fixture-finished-'+input.homeworkId,now);return {ok:true,submission,status:submission.status,updatedAt:now};}
 return {ok:false,error:'No hosted access in fixture'};
};
window.fetch=async()=>new Response('{}',{status:200,headers:{'content-type':'application/json'}});
const root=createRoot(document.getElementById('root'));
async function mount(){
 const pathname=location.pathname, secondary=pathname.startsWith('/secondary'), portal=secondary?'/secondary':'/primary', tone=secondary?'secondary':'primary', parts=pathname.split('/');
 try {
  if(pathname.includes('/homework/')||pathname.startsWith('/homework/')){
   const homeworkId=parts.at(-1),params=Promise.resolve({homeworkId});
   const Page=pathname.startsWith('/homework/')?HomeworkRouterPage:secondary?SecondaryHomeworkPage:PrimaryHomeworkPage;
   const view=await Page({params});root.render(secondary?<SecondaryChrome>{view}</SecondaryChrome>:view);
  }else if(pathname==='/login'){root.render(<h1>Fixture sign-in required</h1>);}
  else if(pathname.includes('/class/')){
   const view=<main style={{maxWidth:750,margin:'auto',padding:12}}><h1>My class</h1><ClassroomHomeworkSideCard items={work} tone={tone} homeworkBasePath={portal}/></main>;root.render(secondary?<SecondaryChrome>{view}</SecondaryChrome>:<PrimaryChrome>{view}</PrimaryChrome>);
  }else{
   const view=<main style={{maxWidth:760,margin:'auto',padding:12}}><TodaysLearningAssignments enrolled={q.get('empty')!=='1'} items={q.get('noWork')==='1'?[]:work} showGreeting={false} tone={tone} homeworkPathPrefix={portal+'/homework'}/></main>;root.render(secondary?<SecondaryChrome>{view}</SecondaryChrome>:<PrimaryChrome>{view}</PrimaryChrome>);
  }
 } catch(e){if(e.message==='FIXTURE_NOT_FOUND') root.render(<h1>Fixture not found</h1>);else if(e.message!=='FIXTURE_REDIRECT')throw e;}
}
void mount();
`);
const aliases={
 "next/link":"link","next/navigation":"navigation","next/image":"image","next/dynamic":"dynamic",
 "server-only":"empty","next/cache":"cache","next/headers":"headers",
 "@/lib/supabase/server":"server","@/lib/supabase/client":"client",
 "@/lib/data/class-homework":"homework","@/lib/data/homework-writing-submissions":"writing",
 "@/lib/data/assessment-attempts":"assessment","@/lib/data/homework-collection-attempts":"collection",
 "@/lib/data/homework-collection-speaking-recordings":"collection-speaking","@/lib/data/homework-template-submissions":"templates",
};
const contents={
 link:`import React from 'react';export default function Link({children,href,prefetch,scroll,replace,...props}){const u=new URL(href,location.href);if(u.origin===location.origin)for(const key of ['band','role','student']){const v=new URLSearchParams(location.search).get(key);if(v&&!u.searchParams.has(key))u.searchParams.set(key,v)}return <a {...props} href={u.origin===location.origin?u.pathname+u.search:u.href}>{children}</a>}`,
 navigation:`export function usePathname(){return location.pathname}export function useSearchParams(){return new URLSearchParams(location.search)}export function useRouter(){return {push:u=>location.assign(u),replace:u=>location.replace(u),refresh:()=>location.reload(),back:()=>history.back()}} export function redirect(u){const url=new URL(u,location.href);for(const key of ['band','role','student']){const v=new URLSearchParams(location.search).get(key);if(v&&!url.searchParams.has(key))url.searchParams.set(key,v)}location.replace(url);throw Error('FIXTURE_REDIRECT')}export function notFound(){throw Error('FIXTURE_NOT_FOUND')}`,
 image:`import React from 'react';export default function Image({fill,priority,unoptimized,sizes,loader,...props}){return <img {...props} style={{...props.style,...(fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{})}}/>}`,
 dynamic:`import React from 'react';export default function dynamic(factory,opts){const Lazy=React.lazy(factory);return props=><React.Suspense fallback={opts?.loading?.()||null}><Lazy {...props}/></React.Suspense>}`,
 empty:'',cache:'export function unstable_noStore(){}export function revalidatePath(){}export function revalidateTag(){}export const cache=f=>f;',headers:'export async function headers(){return new Headers()}export async function cookies(){return {getAll:()=>[],get:()=>undefined,set:()=>{}}}',
 server:'export async function createClient(){return {auth:{getUser:async()=>({data:{user:window.__fixtureUser},error:null})}}}',
 client:'export function createClient(){return {auth:{getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}}}',
 homework:`export async function getHomeworkForStudent(id){const item=window.__work.find(i=>i.id===id);return item?{ok:true,homework:item,quizQuestions:item.payload.questions||[]}:{ok:false,recovery:'return_home'}}`,
 writing:`export async function getMyHomeworkWritingSubmission(id){const authored=JSON.parse(localStorage.getItem("fixture-authoring")||"[]").some(row=>row.id===id);return JSON.parse(localStorage.getItem(authored?"wke-acceptance-writing:"+window.__fixtureUser.id+":"+id:"wke-fixture-writing")||"null")}`,
 assessment:'export async function getMyAssessmentAttempt(id){return JSON.parse(localStorage.getItem("wke-fixture-assessment:"+window.__fixtureUser.id+":"+id)||"null")}export async function getMyAssessmentSpeakingRecordings(){return []}export async function getMyAssessmentSpeakingReview(){return null}',
 collection:'export async function getMyHomeworkCollectionAttempt(id){return JSON.parse(localStorage.getItem("wke-fixture-collection:"+window.__fixtureUser.id+":"+id)||"null")}',
 "collection-speaking":'export async function getMyHomeworkCollectionSpeakingRecordings(id){return JSON.parse(localStorage.getItem("wke-fixture-recordings:"+window.__fixtureUser.id+":"+id)||"[]")}',
 templates:'export async function getMyHomeworkTemplateSubmission(id){return JSON.parse(localStorage.getItem("wke-fixture-template:"+window.__fixtureUser.id+":"+id)||"null")}export async function getMyHomeworkTemplateSpeakingRecordings(){return []}',
};
await build({entryPoints:[entry],outdir:out,entryNames:"fixture",bundle:true,format:"esm",jsx:"automatic",nodePaths:[path.join(web,"node_modules")],tsconfig:path.join(web,"tsconfig.json"),define:{"process.env.NODE_ENV":'"development"',"process.env.NEXT_PUBLIC_SUPABASE_URL":'""',"process.env.NEXT_PUBLIC_MEDIA_BASE_URL":'""',"process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY":'""'},loader:{".woff2":"empty",".png":"dataurl",".svg":"dataurl",".mp3":"empty",".webp":"dataurl"},plugins:[{name:"student-local-only",setup(b){
 b.onResolve({filter:/.*/},args=>{const alias=aliases[args.path];if(alias)return {path:alias,namespace:"fixture"}});
 b.onLoad({filter:/[\\/]lib[\\/]actions[\\/].*\.ts$/},async({path:file})=>{const source=ts.createSourceFile(file,await fs.readFile(file,"utf8"),ts.ScriptTarget.Latest,true),names=[];for(const node of source.statements)if(node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)){if(ts.isFunctionDeclaration(node)&&node.name)names.push(node.name.text);if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations)if(ts.isIdentifier(d.name))names.push(d.name.text)}return {loader:"js",contents:names.map(name=>"export const "+name+"=async(...args)=>window.__fixtureAction("+JSON.stringify(name)+",args);").join("\n")}});
 b.onLoad({filter:/.*/,namespace:"fixture"},({path:name})=>({loader:"jsx",resolveDir:web,contents:contents[name]}));
}}],logLevel:"warning"});
const globals=await fs.readFile(path.join(web,"app/globals.css"),"utf8");
const css=await postcss([tailwind({base:web})]).process(globals+' @source "../../web/components"; body{margin:0;font-family:Arial,sans-serif}',{from:path.join(web,"utilities.css")});
await fs.writeFile(path.join(out,"utilities.css"),css.css);
await fs.writeFile(path.join(out,"index.html"),'<!doctype html><html class="h-full"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Local synthetic student work</title><link rel="stylesheet" href="/utilities.css"><link rel="stylesheet" href="/fixture.css"></head><body class="min-h-full"><div id="root"></div><script>window.process={env:{NODE_ENV:"development"}};</script><script type="module" src="/fixture.js"></script></body></html>');
const teacherOut=path.resolve(web,'../output/teacher-homework-review-qa');
if(process.env.HOMEWORK_ACCEPTANCE==='1'){
 const {execFileSync}=await import('node:child_process');
 execFileSync(process.execPath,[path.join(web,'scripts/preview-teacher-homework-review.mjs')],{cwd:web,env:{...process.env,FIXTURE_BUILD_ONLY:'1'},stdio:'inherit'});
}
http.createServer(async(req,res)=>{const pathname=new URL(req.url,"http://127.0.0.1").pathname;const teacherAsset=process.env.HOMEWORK_ACCEPTANCE==='1'&&pathname.startsWith('/teacher-qa/');const teacherPage=process.env.HOMEWORK_ACCEPTANCE==='1'&&pathname.startsWith('/teacher/classes/');const teacherName=pathname.split('/').at(-1);const file=teacherAsset&&['fixture.js','fixture.css','utilities.css'].includes(teacherName)?path.join(teacherOut,teacherName):teacherPage?path.join(teacherOut,'index.html'):pathname==="/teacher-resources/school.webp"?path.join(web,"public",pathname.slice(1)):path.join(out,["/fixture.js","/fixture.css","/utilities.css"].includes(pathname)?pathname.slice(1):"index.html");res.setHeader("Content-Type",file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":file.endsWith(".webp")?"image/webp":"text/html");res.setHeader("Content-Security-Policy","connect-src 'self'; img-src 'self' data:; frame-src 'none'");try{res.end(await fs.readFile(file))}catch{res.statusCode=404;res.end("Not found")}}).listen(Number(process.env.PORT||4528),"127.0.0.1",()=>console.log("Homework reliability fixture port "+(process.env.PORT||4528)));
