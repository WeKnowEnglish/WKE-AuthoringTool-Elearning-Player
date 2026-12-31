import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll,beforeAll,beforeEach,describe,expect,it,vi } from "vitest";
const mock=vi.hoisted(()=>({getUser:vi.fn(),service:vi.fn(),allow:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({createClient:vi.fn(async()=>({auth:{getUser:mock.getUser}}))}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:mock.service}));
vi.mock("@/lib/rate-limit",()=>({rateLimitAllow:mock.allow}));
import { GET,POST } from "@/app/api/teacher-training/discussions/route";
import { GET as adminGet,POST as adminPost } from "@/app/api/teacher-training/discussions/admin/route";
import { discussionEnvironment,sameOriginDiscussion } from "./server";

const A="11111111-1111-4111-8111-111111111111", B="22222222-2222-4222-8222-222222222222", C="33333333-3333-4333-8333-333333333333";
const prompt="m01-learning-reflection";
const input={action:"submit",promptId:prompt,displayName:"Teacher River",response:"I would make a fictional information gap so both learners ask and answer.",publicConsent:true};
const actor=(id=A,app_metadata:Record<string,unknown>={role:"teacher",teacher_access_status:"approved"},verified=true)=>({id,email:"fixture@example.test",app_metadata,user_metadata:{role:"teacher",admin:true},email_confirmed_at:verified?"2026-12-30T00:00:00Z":null});
const asUser=(user:unknown)=>mock.getUser.mockResolvedValue({data:{user},error:null});
const host="https://preview.weknowenglish.online";
const req=(body:unknown,admin=false,headers:Record<string,string>={},origin=host)=>new Request(origin+"/api/teacher-training/discussions"+(admin?"/admin":""),{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,"sec-fetch-site":"same-origin",...headers},body:JSON.stringify(body)});
const getReq=(admin=false,origin=host)=>new Request(origin+"/api/teacher-training/discussions"+(admin?"/admin":"?prompt="+prompt));
let db:PGlite;
const rpcParameters:Record<string,string[]>={
  get_teacher_training_discussion:["p_environment","p_prompt","p_viewer"],
  submit_teacher_training_discussion:["p_environment","p_prompt","p_actor","p_name","p_response","p_consent"],
  withdraw_teacher_training_discussion:["p_environment","p_prompt","p_actor"],
  review_teacher_training_discussions:["p_environment"],
  moderate_teacher_training_discussion:["p_environment","p_id","p_admin","p_action"],
};
const fakeService={rpc:(name:string,params:Record<string,unknown>)=>({abortSignal:async()=>{
  try{
    const fields=rpcParameters[name];
    if(!fields)throw new Error("Unexpected RPC");
    const result=await db.query<{result:unknown}>("select public."+name+"("+fields.map((_,i)=>"$"+(i+1)).join(",")+") result",fields.map(field=>params[field]));
    return {data:result.rows[0]?.result,error:null};
  }catch{return {data:null,error:{message:"private internal failure"}};}
}})};

describe.sequential("discussion route with verified auth fixtures and real isolated SQL RPCs",()=>{
  beforeAll(async()=>{
    vi.stubEnv("APP_ORIGIN","");vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN","");
    db=new PGlite();
    await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);");
    await db.query("insert into auth.users values ($1),($2),($3)",[A,B,C]);
    await db.exec(readFileSync(new URL("../../supabase/migrations/20261231162500_teacher_training_discussions.sql",import.meta.url),"utf8"));
    await db.exec("set role service_role");
  },30000);
  beforeEach(()=>{mock.service.mockReturnValue(fakeService);mock.allow.mockResolvedValue(true);asUser(null);});
  afterAll(async()=>{await db.close();vi.unstubAllEnvs();});
  it("loads an honest public list for anonymous learners, no account needed",async()=>{
    const result=await GET(getReq());
    expect(result.status).toBe(200);
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(await result.json()).toEqual({responses:[],ownStatus:null,viewer:"anonymous"});
    expect((await GET(new Request(host+"/api/teacher-training/discussions?prompt=private-answer"))).status).toBe(404);
  });
  it("denies submission unless server-authenticated, verified, active teacher metadata",async()=>{
    expect((await POST(req(input))).status).toBe(401);
    asUser(actor(A,{role:"teacher"},false));
    expect((await POST(req(input))).status).toBe(401);
    for(const metadata of [{role:"student"},{role:"parent"},{role:"teacher",teacher_access_status:"suspended"},{role:"teacher",teacher_access_status:"pending"},{role:"teacher",must_change_password:true}]){
      asUser(actor(A,metadata));
      expect((await POST(req(input))).status).toBe(403);
    }
    expect((await adminGet(getReq(true))).status).toBe(403);
    expect((await adminPost(req({id:A,action:"approve"},true))).status).toBe(403);
  });
  it("requires distinct public consent, allowed prompt, bounded plain text and same origin",async()=>{
    asUser(actor());
    for(const mutation of [{...input,publicConsent:false},{...input,teacherId:B},{...input,status:"approved"},{...input,promptId:"private-answer"},{...input,displayName:"a@example.test"},{...input,response:"Call me at 123-456-7890 for more detail."},{...input,response:"Read more at https://example.test/about."},{...input,response:"A".repeat(601)},{...input,response:"Short"}]){
      expect((await POST(req(mutation))).status).toBe(400);
    }
    expect((await POST(req(input,false,{Origin:"https://other.example"}))).status).toBe(403);
    expect((await POST(req(input,false,{"sec-fetch-site":"cross-site"}))).status).toBe(403);
    expect((await POST(req(input,false,{"x-forwarded-host":"weknowenglish.online"}))).status).toBe(403);
    expect((await POST(req(input,false,{"content-type":"text/plain"}))).status).toBe(415);
    expect((await POST(req({...input,response:"x".repeat(5000)}))).status).toBe(413);
    mock.allow.mockResolvedValue(false);
    expect((await POST(req(input))).status).toBe(429);
  });
  it("submits pending, can only see own status, and rejects duplicate and rapid cross-prompt posts",async()=>{
    asUser(actor());
    expect((await POST(req(input))).status).toBe(200);
    expect(JSON.stringify(mock.allow.mock.calls)).not.toContain(A);
    expect(await (await GET(getReq())).json()).toEqual({responses:[],ownStatus:"pending",viewer:"teacher"});
    expect((await POST(req(input))).status).toBe(409);
    expect((await POST(req({...input,promptId:"m01-classroom-approach"}))).status).toBe(429);
    expect((await adminGet(getReq(true))).status).toBe(403);
    asUser(actor(B));
    expect(await (await GET(getReq())).json()).toEqual({responses:[],ownStatus:null,viewer:"teacher"});
    expect((await POST(req({action:"withdraw",promptId:prompt}))).status).toBe(404);
  });
  it("allows only verified admins to approve, then exposes only public text/name",async()=>{
    asUser(actor(C,{role:"teacher",admin:true},false));
    expect((await adminGet(getReq(true))).status).toBe(403);
    asUser(actor(C,{role:"teacher",admin:true}));
    const queue=await (await adminGet(getReq(true))).json();
    expect(queue.environment).toBe("preview");
    expect(queue.items).toEqual([{id:expect.any(String),displayName:"Teacher River",response:input.response,promptId:prompt,status:"pending"}]);
    const id=queue.items[0].id;
    expect((await adminPost(req({id,action:"approve",environment:"production"},true))).status).toBe(400);
    expect((await adminPost(req({id,action:"approve"},true,{},"https://weknowenglish.online"))).status).toBe(409);
    expect((await adminPost(req({id,action:"approve"},true))).status).toBe(200);
    asUser(null);
    expect(await (await GET(getReq())).json()).toEqual({responses:[{displayName:"Teacher River",response:input.response}],ownStatus:null,viewer:"anonymous"});
    expect(await (await GET(getReq(false,"https://weknowenglish.online"))).json()).toEqual({responses:[],ownStatus:null,viewer:"anonymous"});
    asUser(actor(B));
    expect((await POST(req({action:"withdraw",promptId:prompt,teacherId:A}))).status).toBe(400);
    expect((await POST(req({action:"withdraw",promptId:prompt}))).status).toBe(404);
    // Owner can withdraw even after their verified account loses teacher privileges.
    asUser(actor(A,{role:"teacher",teacher_access_status:"suspended"}));
    expect(await (await GET(getReq())).json()).toEqual({responses:[{displayName:"Teacher River",response:input.response}],ownStatus:"approved",viewer:"reader"});
    expect((await POST(req({action:"withdraw",promptId:prompt}))).status).toBe(200);
    expect(await (await GET(getReq())).json()).toEqual({responses:[],ownStatus:"withdrawn",viewer:"reader"});
    asUser(actor(C,{role:"teacher",admin:true}));
    expect((await adminPost(req({id,action:"approve"},true))).status).toBe(409);
  });
  it("allows rejection/removal and degrades without exposing private errors",async()=>{
    asUser(actor(B));expect((await POST(req(input))).status).toBe(200);
    asUser(actor(C,{role:"teacher",admin:true}));
    const queue=await (await adminGet(getReq(true))).json();
    const id=queue.items[0].id;
    expect((await adminPost(req({id,action:"reject"},true))).status).toBe(200);
    asUser(actor(B));expect(await (await GET(getReq())).json()).toEqual({responses:[],ownStatus:"rejected",viewer:"teacher"});
    mock.service.mockReturnValue(null);
    const unavailable=await GET(getReq());
    expect(unavailable.status).toBe(503);
    expect(await unavailable.text()).not.toContain("fixture@example.test");
  });
  it("fails closed on conflicting host/config, recognises trusted local QA and forwarded host",()=>{
    expect(discussionEnvironment(getReq(),"https://weknowenglish.online")).toBeNull();
    expect(discussionEnvironment(new Request("http://127.0.0.1:3202/api/teacher-training/discussions"),"http://127.0.0.1:3202")).toBe("qa");
    expect(discussionEnvironment(new Request("https://unknown.test/api/teacher-training/discussions"),"")).toBeNull();
    expect(discussionEnvironment(getReq(),"http://127.0.0.1:3202")).toBeNull();
    const forwarded=new Request("http://127.0.0.1:3000/api/teacher-training/discussions",{headers:{Origin:host,"x-forwarded-host":"preview.weknowenglish.online","x-forwarded-proto":"https"}});
    expect(discussionEnvironment(forwarded,host)).toBe("preview");
    expect(sameOriginDiscussion(forwarded,"preview")).toBe(true);
    expect(sameOriginDiscussion(forwarded,"production")).toBe(false);
  });
});
