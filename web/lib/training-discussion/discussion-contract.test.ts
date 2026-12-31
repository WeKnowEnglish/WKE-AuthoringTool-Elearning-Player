import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TRAINING_DISCUSSION_PROMPTS } from "./prompts";

const sql=readFileSync(new URL("../../supabase/migrations/20261231162500_teacher_training_discussions.sql",import.meta.url),"utf8");
const A="11111111-1111-4111-8111-111111111111", B="22222222-2222-4222-8222-222222222222", C="33333333-3333-4333-8333-333333333333";
const P="m01-learning-reflection", Q="m01-classroom-approach", R="m01-lesson-repair";
const phrase="I would model the language and use a meaningful information gap.";
let db:PGlite;
const query=async<T>(q:string,params:unknown[]=[]) => (await db.query<{result:T}>(q,params)).rows[0]?.result;
const submit=(env:string,prompt:string,actor:string,name="Teacher River",body=phrase,consent=true)=>query<string>("select public.submit_teacher_training_discussion($1,$2,$3::uuid,$4,$5,$6) result",[env,prompt,actor,name,body,consent]);
const get=(env:string,prompt:string,actor:string|null=null)=>query<{responses:unknown[];ownStatus:string|null}>("select public.get_teacher_training_discussion($1,$2,$3::uuid) result",[env,prompt,actor]);
const review=(env:string)=>query<Array<{id:string;displayName:string;status:string;promptId:string;response:string}>>("select public.review_teacher_training_discussions($1) result",[env]);
const moderate=(env:string,id:string,action:string)=>query<boolean>("select public.moderate_teacher_training_discussion($1,$2::uuid,$3::uuid,$4) result",[env,id,C,action]);
const withdraw=(env:string,prompt:string,actor:string)=>query<boolean>("select public.withdraw_teacher_training_discussion($1,$2,$3::uuid) result",[env,prompt,actor]);

describe.sequential("isolated PostgreSQL discussion contract",()=>{
  beforeAll(async()=>{
    db=new PGlite();
    await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text);");
    await db.query("insert into auth.users values ($1,'a@fixture.test'),($2,'b@fixture.test'),($3,'c@fixture.test')",[A,B,C]);
    await db.exec(sql);
  },30000);
  afterAll(async()=>{await db.close();});
  it("restricts table and all RPCs from direct browser roles",async()=>{
    const rls=(await db.query<{relrowsecurity:boolean}>("select relrowsecurity from pg_class where relname='teacher_training_discussion_responses'")).rows[0];
    expect(rls?.relrowsecurity).toBe(true);
    const rpcCalls=[
      ["select public.get_teacher_training_discussion('qa','m01-learning-reflection',null)",[]],
      ["select public.submit_teacher_training_discussion('qa','m01-learning-reflection',$1,'Teacher River',$2,true)",[A,phrase]],
      ["select public.withdraw_teacher_training_discussion('qa','m01-learning-reflection',$1)",[A]],
      ["select public.review_teacher_training_discussions('qa')",[]],
      ["select public.moderate_teacher_training_discussion('qa',$1,$2,'approve')",[A,B]],
    ] as const;
    for(const role of ["anon","authenticated"]){
      await db.exec("set role "+role);
      await expect(db.query("select * from public.teacher_training_discussion_responses")).rejects.toThrow();
      await expect(db.query("insert into public.teacher_training_discussion_responses(teacher_id,environment,prompt_id,display_name,response,consent_version) values ($1,'qa','m01-learning-reflection','Teacher River',$2,'teacher_training_discussion_v1')",[A,phrase])).rejects.toThrow();
      await expect(db.query("update public.teacher_training_discussion_responses set status='approved'")).rejects.toThrow();
      await expect(db.query("delete from public.teacher_training_discussion_responses")).rejects.toThrow();
      for(const [statement,params] of rpcCalls)await expect(db.query(statement,[...params])).rejects.toThrow();
      await db.exec("reset role");
    }
  });
  it("allows one explicitly consented pending response, no public visibility or private status leakage",async()=>{
    await db.exec("set role service_role");
    expect(await submit("qa",P,A,"Teacher River",phrase,false)).toBe("invalid");
    expect(await submit("qa",P,A)).toBe("created");
    expect(await submit("qa",P,A)).toBe("duplicate");
    expect(await submit("qa",Q,A)).toBe("rate_limited");
    expect(await get("qa",P)).toEqual({responses:[],ownStatus:null});
    expect(await get("qa",P,B)).toEqual({responses:[],ownStatus:null});
    expect(await get("qa",P,A)).toEqual({responses:[],ownStatus:"pending"});
    expect(await get("preview",P,A)).toEqual({responses:[],ownStatus:null});
    expect(await get("production",P,A)).toEqual({responses:[],ownStatus:null});
    const moderation=await review("qa");
    expect(moderation).toEqual([{id:expect.any(String),promptId:P,displayName:"Teacher River",response:phrase,status:"pending"}]);
    expect(await review("preview")).toEqual([]);
    await db.exec("reset role");
  });
  it("moderation is environment-scoped, approval exposes only name and response, withdrawal erases and blocks stale approval",async()=>{
    await db.exec("set role service_role");
    const [item]=await review("qa");
    expect(await moderate("production",item.id,"approve")).toBe(false);
    expect(await moderate("qa",item.id,"approve")).toBe(true);
    expect(await get("qa",P)).toEqual({responses:[{displayName:"Teacher River",response:phrase}],ownStatus:null});
    expect(await get("qa",P,A)).toEqual({responses:[{displayName:"Teacher River",response:phrase}],ownStatus:"approved"});
    expect(await withdraw("qa",P,B)).toBe(false);
    expect(await withdraw("preview",P,A)).toBe(false);
    expect(await withdraw("qa",P,A)).toBe(true);
    expect(await withdraw("qa",P,A)).toBe(true);
    expect(await moderate("qa",item.id,"approve")).toBe(false);
    expect(await get("qa",P)).toEqual({responses:[],ownStatus:null});
    expect(await get("qa",P,A)).toEqual({responses:[],ownStatus:"withdrawn"});
    expect(await submit("qa",P,A)).toBe("duplicate");
    const row=(await db.query("select display_name,response,status,consent_version from public.teacher_training_discussion_responses where id=$1",[item.id])).rows[0];
    expect(row).toEqual({display_name:null,response:null,status:"withdrawn",consent_version:"teacher_training_discussion_v1"});
    await db.exec("reset role");
  });
  it("rejects/removes without retaining body; checks allowed prompts and bounds",async()=>{
    await db.exec("set role service_role");
    expect(await submit("qa",R,B)).toBe("created");
    const [item]=await review("qa");
    expect(await moderate("qa",item.id,"reject")).toBe(true);
    expect(await moderate("qa",item.id,"approve")).toBe(false);
    expect(await get("qa",R,B)).toEqual({responses:[],ownStatus:"rejected"});
    const row=(await db.query("select display_name,response,status from public.teacher_training_discussion_responses where id=$1",[item.id])).rows[0];
    expect(row).toEqual({display_name:null,response:null,status:"rejected"});
    expect(await submit("preview",P,B)).toBe("created");
    expect(await submit("production",P,B)).toBe("created");
    const [previewItem]=await review("preview");
    expect(await moderate("preview",previewItem.id,"approve")).toBe(true);
    expect(await get("preview",P)).toEqual({responses:[{displayName:"Teacher River",response:phrase}],ownStatus:null});
    expect(await get("production",P)).toEqual({responses:[],ownStatus:null});
    expect(await moderate("preview",previewItem.id,"reject")).toBe(true);
    expect(await get("preview",P)).toEqual({responses:[],ownStatus:null});
    await expect(submit("qa","private-answer",C)).rejects.toThrow();
    await expect(submit("unknown",P,C)).rejects.toThrow();
    await expect(submit("qa",P,C,"x".repeat(41))).rejects.toThrow();
    await expect(submit("qa",P,C,"Teacher River","x".repeat(601))).rejects.toThrow();
    expect(Object.keys(TRAINING_DISCUSSION_PROMPTS)).toEqual([P,Q,R]);
    await db.exec("reset role");
  });
});
