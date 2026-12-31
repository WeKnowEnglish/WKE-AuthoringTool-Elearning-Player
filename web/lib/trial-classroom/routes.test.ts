import { beforeEach,expect,it,vi } from "vitest";
const f=vi.hoisted(()=>({enabled:true,cookie:undefined as string|undefined,access:null as null|Record<string,unknown>,oldLease:null as null|Record<string,unknown>,rpc:vi.fn(),event:vi.fn(),transition:vi.fn()}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>f.cookie?{value:f.cookie}:undefined})}));
vi.mock("@/lib/trial-classroom/server",()=>({trialEnabled:()=>f.enabled,trialCookie:()=>"trial-cookie",newTrialSecret:()=>"a".repeat(43),
  getTrial:async()=>({state:"waiting",generation:1}),authorizeTrial:async()=>f.access,trialDb:()=>({rpc:f.rpc,from:()=>{const q={select:()=>q,eq:()=>q,gt:()=>q,maybeSingle:async()=>({data:f.oldLease})};return q;}}),
  hashTrialSecret:(value:string)=>`digest:${value}`,trialEvent:f.event,transitionTrial:f.transition}));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot",()=>({getClassroomRuntimeSnapshot:vi.fn()}));
vi.mock("@/lib/rate-limit",()=>({rateLimitAllow:async()=>true}));
import {GET,POST} from "@/app/api/trial-classroom/[sessionId]/route";
const sessionId="vcs_trial_11111111111111111111111111111111";
const context={params:Promise.resolve({sessionId})};
const request=(body:unknown,origin="https://preview.weknowenglish.online")=>new Request(`https://preview.weknowenglish.online/api/trial-classroom/${sessionId}`,{method:"POST",headers:{origin},body:JSON.stringify(body)});
beforeEach(()=>{vi.stubEnv("NATIVE_TRIAL_ENVIRONMENT","preview");vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");vi.clearAllMocks();f.enabled=true;f.cookie=undefined;f.access=null;f.oldLease=null;vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN","");});
it("GET link previews and prepare do not consume admission or store contact",async()=>{
  expect((await GET(new Request("https://preview.weknowenglish.online/trial"),context)).status).toBe(403);
  const response=await POST(request({action:"prepare"}),context);
  expect(response.status).toBe(200);
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  expect(response.headers.get("set-cookie")).toContain("SameSite=strict");
  expect(f.rpc).not.toHaveBeenCalled();
});
it("requires explicit enabled state, same Origin, valid email and no role/user ID fields",async()=>{
  const body={action:"admit",email:"synthetic@example.test",invitation:"a".repeat(43)};
  f.enabled=false;expect((await POST(request(body),context)).status).toBe(404);f.enabled=true;
  expect((await POST(request(body,"https://evil.example.test"),context)).status).toBe(403);
  expect((await POST(request({...body,role:"host"}),context)).status).toBe(400);
  expect((await POST(request({...body,userId:"admin"}),context)).status).toBe(400);
  expect((await POST(request({...body,email:"invalid"}),context)).status).toBe(400);
  expect(f.rpc).not.toHaveBeenCalled();
});
it("keeps the prepared browser identity stable, but rotates it for an explicitly reissued seat",async()=>{
  f.cookie="browser";
  expect((await POST(request({action:"prepare"}),context)).headers.get("set-cookie")).toBeNull();
  f.oldLease={generation:0,revoked_at:"2026-01-01"};
  expect((await POST(request({action:"prepare"}),context)).headers.get("set-cookie")).toContain("HttpOnly");
  expect(f.rpc).not.toHaveBeenCalled();
});
it("permits a revoked family's continuation attribution without restoring classroom access",async()=>{
  f.cookie="browser";f.oldLease={id:"old-lease",generation:0,revoked_at:"2026-01-01"};
  expect((await POST(request({action:"cta"}),context)).status).toBe(200);
  expect(f.event).toHaveBeenCalledWith(expect.any(Object),"old-lease","cta");
  expect((await GET(new Request("https://preview.weknowenglish.online/trial"),context)).status).toBe(403);
});
it("requires the browser credential and hashes secrets before atomic admission",async()=>{
  const body={action:"admit",email:"Synthetic@example.test",invitation:"a".repeat(43)};
  expect((await POST(request(body),context)).status).toBe(409);
  f.cookie="browser-secret";f.rpc.mockResolvedValue({data:"lease"});f.access={role:"member"};
  const response=await POST(request(body),context);
  expect(response.status).toBe(200);
  expect(f.rpc).toHaveBeenCalledWith("admit_native_trial",expect.objectContaining({p_email:"synthetic@example.test",p_credential:"digest:browser-secret",p_invite:`digest:${body.invitation}`}));
  const result=JSON.stringify(await response.json());
  expect(result).not.toContain("synthetic@example.test");expect(result).not.toContain("browser-secret");
});
it("reports capacity/revocation and retryable persistence failures without account creation",async()=>{
  f.cookie="credential";const body={action:"admit",email:"synthetic@example.test",invitation:"a".repeat(43)};
  f.rpc.mockResolvedValue({data:null});expect((await POST(request(body),context)).status).toBe(403);
  f.rpc.mockResolvedValue({error:{message:"private-db-detail"}});
  const response=await POST(request(body),context);expect(response.status).toBe(503);
  expect(JSON.stringify(await response.json())).not.toContain("private-db-detail");
});
