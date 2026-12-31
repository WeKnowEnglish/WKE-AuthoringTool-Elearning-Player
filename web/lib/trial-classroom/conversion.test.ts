import {afterEach,beforeEach,expect,it,vi} from "vitest";
import type {User} from "@supabase/supabase-js";
const f=vi.hoisted(()=>({enabled:true,leadEmail:"family@example.test",cta:true,linked:[] as unknown[],events:vi.fn(),rpc:vi.fn(),cookie:true}));
vi.mock("next/headers",()=>({cookies:async()=>({getAll:()=>f.cookie?[{name:"__Host-wke_trial_vcs_trial_11111111111111111111111111111111",value:"credential"}]:[]})}));
vi.mock("@/lib/trial-classroom/server",()=>({trialEnabled:()=>f.enabled,hashTrialSecret:()=>"digest",getTrial:async()=>({session_id:"trial"}),trialEvent:f.events,
  trialDb:()=>({from:(table:string)=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:table==="native_trial_leases"?{id:"lease",parent_email:f.leadEmail,admitted_at:"2026-12-31T10:00:00Z"}:f.cta?{subject:"lease"}:null})};return q;}})}));
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({rpc:f.rpc})}));
import {observeTrialConversion} from "./conversion";
const user={id:"verified-user",email:"family@example.test",created_at:"2026-12-31T11:00:00Z",email_confirmed_at:"2026-12-31T11:01:00Z"} as User;
beforeEach(()=>{vi.stubEnv("NATIVE_TRIAL_ENVIRONMENT","preview");vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");vi.clearAllMocks();f.enabled=true;f.cta=true;f.cookie=true;f.leadEmail=user.email!;f.rpc.mockResolvedValue({data:[{student_id:"existing-authorized-child"}]});});
afterEach(()=>vi.unstubAllEnvs());
it("never infers conversion from an unverified email or another account",async()=>{
  await observeTrialConversion({...user,email_confirmed_at:undefined},1);
  await observeTrialConversion({...user,email:"other@example.test"},1);
  expect(f.events).not.toHaveBeenCalled();expect(f.rpc).not.toHaveBeenCalled();
});
it("requires explicit CTA and a matching browser before any conversion observation",async()=>{
  f.cta=false;await observeTrialConversion(user,1);expect(f.events).not.toHaveBeenCalled();
  f.cta=true;f.cookie=false;await observeTrialConversion(user,1);expect(f.events).not.toHaveBeenCalled();
});
it("records verified signup separately from proof of an existing authorized family relationship",async()=>{
  await observeTrialConversion(user,1);
  expect(f.events.mock.calls.map(call=>call[2])).toEqual(["verified_parent","verified_parent_signup","student_link"]);
  expect(f.rpc).toHaveBeenCalledExactlyOnceWith("parent_linked_students");
  expect(f.events.mock.calls.map(call=>call[1])).toEqual(["lease","lease","lease"]);
});
it("does not mark a guardian link when the normal guardian RPC denies access",async()=>{
  f.rpc.mockResolvedValue({error:{code:"42501"},data:null});await observeTrialConversion(user,1);
  expect(f.events.mock.calls.map(call=>call[2])).toEqual(["verified_parent","verified_parent_signup"]);
});
it("does not count an older account as a new signup or grant anything on disabled trials",async()=>{
  await observeTrialConversion({...user,created_at:"2020-01-01"},0);
  expect(f.events.mock.calls.map(call=>call[2])).toEqual(["verified_parent"]);
  f.events.mockClear();f.enabled=false;await observeTrialConversion(user,1);expect(f.events).not.toHaveBeenCalled();
});
