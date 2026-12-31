/** Optional, lightweight local Chromium acceptance. Uses the actual interactive
 * React components and actual Next request handlers, isolated PGlite RPCs and a
 * mock verified Supabase Auth provider. Next Link and page-shell chrome are
 * replaced only in this fixture; hosted Next deployment is a separate gate.
 * WKE_TRAINING_DISCUSSION_BROWSER=1 npx vitest run lib/training-discussion/discussion-browser.test.ts --maxWorkers=1
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { chromium, expect as pwExpect, type BrowserContext } from "@playwright/test";
import { describe, it, vi, expect } from "vitest";
const mocks=vi.hoisted(()=>({getUser:vi.fn(),service:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({createClient:vi.fn(async()=>({auth:{getUser:mocks.getUser}}))}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:mocks.service}));
vi.mock("@/lib/rate-limit",()=>({rateLimitAllow:async()=>true}));
import { GET,POST } from "@/app/api/teacher-training/discussions/route";
import { GET as adminGet,POST as adminPost } from "@/app/api/teacher-training/discussions/admin/route";

const actors={
  teacher:{id:"11111111-1111-4111-8111-111111111111",app_metadata:{role:"teacher",teacher_access_status:"approved"}},
  second:{id:"22222222-2222-4222-8222-222222222222",app_metadata:{role:"teacher",teacher_access_status:"approved"}},
  admin:{id:"33333333-3333-4333-8333-333333333333",app_metadata:{role:"teacher",admin:true,teacher_access_status:"approved"}},
  student:{id:"44444444-4444-4444-8444-444444444444",app_metadata:{role:"student"}},
  unverified:{id:"55555555-5555-4555-8555-555555555555",app_metadata:{role:"teacher"}},
};
const rpcFields:Record<string,string[]>={
  get_teacher_training_discussion:["p_environment","p_prompt","p_viewer"],
  submit_teacher_training_discussion:["p_environment","p_prompt","p_actor","p_name","p_response","p_consent"],
  withdraw_teacher_training_discussion:["p_environment","p_prompt","p_actor"],
  review_teacher_training_discussions:["p_environment"],
  moderate_teacher_training_discussion:["p_environment","p_id","p_admin","p_action"],
};

describe.skipIf(process.env.WKE_TRAINING_DISCUSSION_BROWSER!=="1")("actual discussion component browser fixture",()=>{
  it("exercises public reading, verified submission, admin approval, escaping, withdrawal/removal and unchanged private work",async()=>{
    const db=new PGlite();
    const contextActor=new AsyncLocalStorage<unknown>();
    let server:ReturnType<typeof createServer>|undefined;
    let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
    const contexts:BrowserContext[]=[];
    const output=path.resolve(process.env.WKE_TRAINING_DISCUSSION_SCREENSHOTS||"tmp/training-discussion-browser");
    mkdirSync(output,{recursive:true});
    vi.stubEnv("APP_ORIGIN","");vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN","");
    try{
      await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);");
      for(const actor of Object.values(actors))await db.query("insert into auth.users values ($1)",[actor.id]);
      await db.exec(readFileSync(new URL("../../supabase/migrations/20261231162500_teacher_training_discussions.sql",import.meta.url),"utf8"));
      await db.exec("set role service_role");
      mocks.getUser.mockImplementation(async()=>({data:{user:contextActor.getStore()??null},error:null}));
      mocks.service.mockReturnValue({rpc:(name:string,values:Record<string,unknown>)=>({abortSignal:async()=>{
        try{
          const fields=rpcFields[name];if(!fields)throw new Error("Unexpected RPC");
          const result=await db.query<{result:unknown}>("select public."+name+"("+fields.map((_,i)=>"$"+(i+1)).join(",")+") result",fields.map(field=>values[field]));
          return {data:result.rows[0]?.result,error:null};
        }catch{return {data:null,error:{message:"isolated fixture failure"}};}
      }})});
      const root=process.cwd();
      const js=(await build({
        stdin:{contents:`import React from "react";import {createRoot} from "react-dom/client";import {TrainingModulePlayer} from "${path.join(root,"components/marketing/training/TrainingModulePlayer.tsx")}";import {TrainingDiscussionReview} from "${path.join(root,"components/teacher/admin/TrainingDiscussionReview.tsx")}";createRoot(document.getElementById("root")).render(location.pathname.startsWith("/teacher/admin")?<main className="mx-auto max-w-5xl p-4"><h1 className="mb-5 text-2xl font-bold">Teacher training discussions · QA fixture</h1><TrainingDiscussionReview/></main>:<main className="min-h-dvh bg-[#f6f7f4] px-4 py-4 text-[#213c47]"><div className="mx-auto max-w-6xl"><p className="text-xs font-bold uppercase text-[#216580]">WKE Teacher training · Local QA fixture</p><h1 className="mt-2 text-3xl font-extrabold">What is ESL teaching?</h1><TrainingModulePlayer/></div></main>);`,resolveDir:root,sourcefile:"discussion-fixture.tsx",loader:"tsx"},
        write:false,bundle:true,format:"iife",platform:"browser",jsx:"automatic",target:"es2020",define:{"process.env.NODE_ENV":'"production"'},
        plugins:[{name:"fixture-next-link",setup(build){build.onResolve({filter:/^next\/link$/},()=>({path:"next-link",namespace:"fixture"}));build.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:'import React from "react";export default function Link({children,...props}){return React.createElement("a",props,children)}',loader:"jsx",resolveDir:root}));}}],
      })).outputFiles[0].text;
      const globalCss=readFileSync(path.join(root,"app/globals.css"),"utf8").replace('@import "tailwindcss";','@import "tailwindcss" source(none);\n@source "../components/marketing/training";\n@source "../components/teacher/admin/TrainingDiscussionReview.tsx";');
      const css=(await postcss([tailwind({base:root})]).process(globalCss,{from:path.join(root,"app/globals.css")})).css+"\n@font-face{font-family:Nunito;src:url('/fixture-font.ttf')} :root{--font-nunito:Nunito, sans-serif} body{margin:0;font-family:Nunito,sans-serif;}";
      const font=readFileSync(path.join(root,"app/fonts/Nunito-Variable.ttf"));
      let origin="";
      server=createServer((incoming,outgoing)=>{
        const respond=(code:number,body:string|Buffer,contentType:string)=>{outgoing.writeHead(code,{"Content-Type":contentType,"Cache-Control":"no-store"});outgoing.end(body);};
        const url=new URL(incoming.url||"/",origin);
        const cookie=/(?:^|;\s*)fixture-actor=([^;]+)/.exec(incoming.headers.cookie||"")?.[1] as keyof typeof actors|undefined;
        const raw=cookie?actors[cookie]:undefined;
        const actor=raw?{...raw,email:cookie+"@fixture.test",user_metadata:{},email_confirmed_at:cookie==="unverified"?null:"2026-01-01T00:00:00Z"}:null;
        void contextActor.run(actor,async()=>{
          try{
            if(url.pathname==="/fixture.js")return respond(200,js,"text/javascript");
            if(url.pathname==="/fixture.css")return respond(200,css,"text/css");
            if(url.pathname==="/fixture-font.ttf")return respond(200,font,"font/ttf");
            if(url.pathname.startsWith("/api/teacher-training/discussions")){
              let body="";for await(const chunk of incoming)body+=chunk;
              const headers=new Headers();for(const [key,value] of Object.entries(incoming.headers))if(typeof value==="string")headers.set(key,value);
              const req=new Request(url,{method:incoming.method,headers,body:incoming.method==="POST"?body:undefined});
              const admin=url.pathname.endsWith("/admin");
              const response=await (incoming.method==="POST"?(admin?adminPost:POST):(admin?adminGet:GET))(req);
              outgoing.writeHead(response.status,Object.fromEntries(response.headers));outgoing.end(await response.text());return;
            }
            if(url.pathname.startsWith("/teacher/admin")){
              const result=await adminGet(new Request(origin+"/api/teacher-training/discussions/admin"));
              if(result.status!==200)return respond(403,"Admin access required","text/plain");
            }
            return respond(200,'<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><script defer src="/fixture.js"></script></head><body><div id="root"></div></body></html>',"text/html");
          }catch{respond(500,"Local fixture error","text/plain");}
        });
      });
      await new Promise<void>(resolve=>server!.listen(0,"127.0.0.1",resolve));
      const address=server.address();if(!address||typeof address==="string")throw new Error("Fixture server not available");
      origin="http://127.0.0.1:"+address.port;
      vi.stubEnv("APP_ORIGIN",origin);
      browser=await chromium.launch({executablePath:process.env.WKE_TRAINING_CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-zygote"]});
      const check=pwExpect.configure({timeout:20_000});
      async function open(name?:keyof typeof actors,mobile=false,admin=false){
        const context=await browser!.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1000}});
        contexts.push(context);
        if(name)await context.addCookies([{name:"fixture-actor",value:name,url:origin}]);
        await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
        const page=await context.newPage();
        await page.goto(origin+(admin?"/teacher/admin/training-discussions":"/teacher-training/what-is-esl-teaching"));
        return page;
      }
      const anonymous=await open(undefined,true);
      await check(anonymous.getByText("No approved responses yet.",{exact:false})).toBeVisible();
      await check(anonymous.getByRole("link",{name:"Sign in to share a response"})).toBeVisible();
      const teacher=await open("teacher",true);
      await teacher.getByLabel("What helped you move from recognizing a language to actually using it?").fill("PRIVATE LOCAL FIXTURE REFLECTION");
      await teacher.getByRole("button",{name:"Write a public response"}).click();
      await check(teacher.getByLabel("Public response",{exact:true})).toHaveValue("");
      const text="In a fictional lesson I give learners different timetables so they have a reason to exchange information.";
      await teacher.getByLabel("Public display name or pseudonym").fill("Fixture Teacher");
      await teacher.getByLabel("Public response",{exact:true}).fill(text);
      await check(teacher.getByRole("button",{name:"Submit for review"})).toBeDisabled();
      await teacher.getByRole("checkbox",{name:/I confirm I am sharing/}).check();
      await teacher.getByRole("button",{name:"Submit for review"}).click();
      await check(teacher.getByText("Your response: Awaiting review")).toBeVisible();
      await anonymous.getByRole("button",{name:"Refresh responses"}).click();
      await check(anonymous.getByText("No approved responses yet.",{exact:false})).toBeVisible();
      await check(anonymous.getByText(text,{exact:true})).toHaveCount(0);
      const admin=await open("admin",false,true);
      await check(admin.getByText(text,{exact:true})).toBeVisible();
      await check(admin.getByText("Environment: qa",{exact:true})).toBeVisible();
      await admin.getByRole("button",{name:"Approve for public display"}).click();
      await check(admin.getByText("Currently public (1)",{exact:true})).toBeVisible();
      await anonymous.getByRole("button",{name:"Refresh responses"}).click();
      await check(anonymous.getByText(text,{exact:true})).toBeVisible();
      await check(anonymous.getByText("PRIVATE LOCAL FIXTURE REFLECTION",{exact:true})).toHaveCount(0);
      await anonymous.getByRole("heading",{name:"Learning from experience"}).scrollIntoViewIfNeeded();
      await anonymous.screenshot({path:path.join(output,"discussion-mobile-react-fixture.png"),animations:"disabled"});
      const second=await open("second");
      await check(second.getByText(text,{exact:true})).toBeVisible();
      await second.getByRole("heading",{name:"Learning from experience"}).scrollIntoViewIfNeeded();
      await second.screenshot({path:path.join(output,"discussion-desktop-react-fixture.png"),animations:"disabled"});
      await check(second.getByRole("button",{name:"Withdraw my response"})).toHaveCount(0);
      const denied=await second.evaluate(async()=>{const result=await fetch("/api/teacher-training/discussions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"withdraw",promptId:"m01-learning-reflection"})});return result.status;});
      expect(denied).toBe(404);
      const student=await open("student");await check(student.getByText(text,{exact:true})).toBeVisible();
      await check(student.getByRole("button",{name:"Write a public response"})).toHaveCount(0);
      expect(await student.evaluate(async()=> (await fetch("/api/teacher-training/discussions/admin")).status)).toBe(403);
      const unverified=await open("unverified");await check(unverified.getByText("Anyone may read.",{exact:false})).toBeVisible();
      await check(unverified.getByRole("button",{name:"Write a public response"})).toHaveCount(0);
      await teacher.getByRole("button",{name:"Refresh responses"}).click();
      await check(teacher.getByText("Your response: Public")).toBeVisible();
      await teacher.getByRole("button",{name:"Withdraw my response"}).click();
      await teacher.getByRole("button",{name:"Confirm withdrawal"}).click();
      await check(teacher.getByText("Your response: Withdrawn")).toBeVisible();
      await anonymous.getByRole("button",{name:"Refresh responses"}).click();
      await check(anonymous.getByText("No approved responses yet.",{exact:false})).toBeVisible();
      const probe="Fixture security probe: <img src=x onerror=window.__trainingXss=1> as plain text.";
      await second.getByRole("button",{name:"Write a public response"}).click();
      await second.getByLabel("Public display name or pseudonym").fill("Fixture Security Probe");
      await second.getByLabel("Public response",{exact:true}).fill(probe);
      await second.getByRole("checkbox",{name:/I confirm I am sharing/}).check();
      await second.getByRole("button",{name:"Submit for review"}).click();
      await check(second.getByText("Your response: Awaiting review")).toBeVisible();
      await admin.getByRole("button",{name:"Refresh queue"}).click();
      await check(admin.getByText(probe,{exact:true})).toBeVisible();
      await admin.getByRole("button",{name:"Approve for public display"}).click();
      await check(admin.getByText("Currently public (1)",{exact:true})).toBeVisible();
      await anonymous.getByRole("button",{name:"Refresh responses"}).click();
      await check(anonymous.getByText(probe,{exact:true})).toBeVisible();
      await check(anonymous.locator("img[src=x]")).toHaveCount(0);
      expect(await anonymous.evaluate(()=>Reflect.get(window,"__trainingXss"))).toBeUndefined();
      await admin.getByRole("button",{name:"Remove from public"}).click();
      await admin.getByRole("button",{name:"Confirm removal"}).click();
      await check(admin.getByText("Currently public (0)",{exact:true})).toBeVisible();
      await anonymous.getByRole("button",{name:"Refresh responses"}).click();
      await check(anonymous.getByText("No approved responses yet.",{exact:false})).toBeVisible();
      await teacher.getByRole("button",{name:"Continue"}).click();
      await check(teacher.getByRole("heading",{name:"What effective ESL teaching looks like"})).toBeVisible();
      await teacher.getByRole("button",{name:"Back",exact:false}).click();
      await check(teacher.getByLabel("What helped you move from recognizing a language to actually using it?")).toHaveValue("PRIVATE LOCAL FIXTURE REFLECTION");
      expect(await anonymous.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      expect((await db.query("select status,display_name,response from public.teacher_training_discussion_responses order by status")).rows).toEqual([{status:"rejected",display_name:null,response:null},{status:"withdrawn",display_name:null,response:null}]);
    }finally{
      await browser?.close();
      if(server)await new Promise<void>(resolve=>server!.close(()=>resolve()));
      await db.close();vi.unstubAllEnvs();
    }
  },120000);
});
