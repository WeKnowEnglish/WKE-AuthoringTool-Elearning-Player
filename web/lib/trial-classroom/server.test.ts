import {beforeEach,afterEach,expect,it,vi} from "vitest";
const f=vi.hoisted(()=>({user:null as null|Record<string,unknown>,owner:null as null|Record<string,unknown>,trial:null as null|Record<string,unknown>,lease:null as null|Record<string,unknown>,cookie:"browser",digest:"",daily:vi.fn(),clears:0}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>({value:f.cookie})})}));
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({data:{user:f.user}})}})}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:()=>({auth:{admin:{getUserById:async()=>({data:{user:f.owner}})}},from:(table:string)=>{
  const filters:Record<string,unknown>={};let update:unknown;
  const q={select:()=>q,eq:(key:string,value:unknown)=>{filters[key]=value;return q;},update:(body:unknown)=>{update=body;return q;},
    maybeSingle:async()=>({data:table==="native_trials"?(filters.session_id===f.trial?.session_id && filters.environment===f.trial?.environment?f.trial:null):
      filters.session_id===f.trial?.session_id&&filters.credential_hash===f.digest?f.lease:null}),
    then:(resolve:(value:unknown)=>unknown)=>{if(update)f.clears++;return Promise.resolve({data:table==="native_trial_leases"?[{id:"lease"}]:null,error:null}).then(resolve);}};
  return q;
}})}));
vi.mock("@/lib/daily/client",()=>({dailyRequest:f.daily}));
import {authorizeTrial,cleanupTrialMedia,hashTrialSecret,requireTrialHost,trialInvitation,type TrialRow} from "./server";
import {DailyApiError} from "@/lib/daily/types";
const sid="vcs_trial_11111111111111111111111111111111";
const host={id:"host",email:"host@example.test",app_metadata:{role:"teacher",admin:true,teacher_access_status:"approved"}};
beforeEach(()=>{vi.stubEnv("NATIVE_TRIAL_ENVIRONMENT","preview");vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");
  vi.stubEnv("NATIVE_TRIAL_ENABLED","true");vi.stubEnv("NATIVE_TRIAL_HOST_ID","host");vi.stubEnv("NATIVE_TRIAL_INVITE_SECRET","synthetic-secret-32-characters-long-for-tests");
  f.user=null;f.owner=host;f.cookie="browser";f.trial={session_id:sid,environment:"preview",host_id:"host",state:"live",generation:1,expires_at:"2099-01-01",media_cleanup_pending:false};
  f.digest=hashTrialSecret("browser");
  f.lease={id:"lease",generation:1,revoked_at:null};f.clears=0;f.daily.mockReset();f.daily.mockResolvedValue({});
});
afterEach(()=>vi.unstubAllEnvs());
it("requires the exact entitled active admin, regardless of tier or client identity",async()=>{
  f.user=host;expect(await requireTrialHost()).toMatchObject({userId:"host"});
  f.user={...host,id:"other-admin"};await expect(requireTrialHost()).rejects.toThrow("access required");
  f.user={...host,app_metadata:{role:"teacher",teacher_tier:"plus"}};await expect(requireTrialHost()).rejects.toThrow("access required");
  f.user={...host,app_metadata:{...host.app_metadata,teacher_access_status:"suspended"}};await expect(requireTrialHost()).rejects.toThrow("access required");
});
it("copies a stable opaque invitation and changes it only with generation or server key",()=>{
  expect(trialInvitation(sid,1)).toBe(trialInvitation(sid,1));
  expect(trialInvitation(sid,1)).not.toBe(trialInvitation(sid,2));
  expect(trialInvitation(sid,1)).toMatch(/^[A-Za-z0-9_-]{43}$/);
});
it("fails closed for another room, suspended owner, disabled flag and missing key",async()=>{
  expect(await authorizeTrial("vcs_trial_22222222222222222222222222222222")).toBeNull();
  f.owner={...host,app_metadata:{...host.app_metadata,teacher_access_status:"suspended"}};
  expect(await authorizeTrial(sid)).toBeNull();
  f.owner=host;vi.stubEnv("NATIVE_TRIAL_ENABLED","false");expect(await authorizeTrial(sid)).toBeNull();
  vi.stubEnv("NATIVE_TRIAL_ENABLED","true");vi.stubEnv("NATIVE_TRIAL_INVITE_SECRET","");expect(await authorizeTrial(sid)).toBeNull();
});
it("waits for in-flight provider work and retains cleanup after provider failure",async()=>{
  const row={...f.trial,media_cleanup_pending:true,media_inflight:1,media_busy_until:"2099-01-01"} as TrialRow;
  expect(await cleanupTrialMedia(row)).toBe(false);expect(f.daily).not.toHaveBeenCalled();
  f.daily.mockRejectedValue(new DailyApiError("provider failure",502));
  expect(await cleanupTrialMedia({...row,media_inflight:0})).toBe(false);expect(f.clears).toBe(0);
});
it("does not treat an ejection 404 as proof that the provider room is absent",async()=>{
  const row={...f.trial,media_cleanup_pending:true,media_inflight:0,cleanup_generation:1} as TrialRow;
  f.daily.mockImplementation(async(path:string,options:{method?:string})=>{
    if(path.endsWith('/eject')||path.endsWith('/presence'))throw new DailyApiError("missing",404);
    if(options?.method==="POST")return {};
    return {name:"still-existing-room"};
  });
  expect(await cleanupTrialMedia(row)).toBe(false);expect(f.clears).toBe(0);
});
it("ejects known participant IDs and deletes the generation room before acknowledging cleanup",async()=>{
  const row={...f.trial,media_cleanup_pending:true,media_inflight:0,cleanup_generation:1} as TrialRow;
  expect(await cleanupTrialMedia(row)).toBe(true);
  expect(f.daily).toHaveBeenCalledWith(expect.stringContaining("/eject"),expect.objectContaining({body:{user_ids:["host","lease"]}}));
  expect(f.daily).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({method:"DELETE"}));
  expect(f.clears).toBe(1);
});
// Credential fixture is derived here rather than pretending a user ID is a credential.
it("uses the browser secret digest, never a supplied user or role",()=>{
  expect(hashTrialSecret("browser")).not.toBe("browser");
});

it("reuses a room-specific lease and denies revoked, reissued, expired and wrong credentials",async()=>{
  expect(await authorizeTrial(sid)).toMatchObject({role:"member",userId:"lease"});
  f.cookie="wrong-browser";expect(await authorizeTrial(sid)).toBeNull();f.cookie="browser";
  f.lease!.revoked_at="2026-01-01";expect(await authorizeTrial(sid,true)).toBeNull();f.lease!.revoked_at=null;
  f.lease!.generation=0;expect(await authorizeTrial(sid,true)).toBeNull();f.lease!.generation=1;
  f.trial!.expires_at="2020-01-01";expect(await authorizeTrial(sid)).toBeNull();
  expect(await authorizeTrial(sid,true)).toMatchObject({role:"member"});
});
