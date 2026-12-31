import { expect,it,afterEach } from "vitest";
import { sameOriginTrialRequest,trialHostEntitled,trialRequest } from "./policy";
const user={id:"brady-active-account",app_metadata:{admin:true}};
afterEach(()=>{delete process.env.APP_ORIGIN;});
it("defaults off and requires the exact active admin ID, independently of teacher tier",()=>{
  expect(trialHostEntitled(user,{},true)).toBe(false);
  expect(trialHostEntitled(user,{enabled:"true",hostId:user.id},true)).toBe(true);
  expect(trialHostEntitled(user,{enabled:"true",hostId:"another-admin"},true)).toBe(false);
  expect(trialHostEntitled(user,{enabled:"true",hostId:user.id},false)).toBe(false);
  expect(trialHostEntitled({...user,banned_until:"2099-01-01"},{enabled:"true",hostId:user.id},true)).toBe(false);
});
it("validates email syntax and rejects role/identity spoofing",()=>{
  const body={action:"admit",invitation:"a".repeat(43),email:"family@example.test"};
  expect(trialRequest.safeParse(body).success).toBe(true);
  for(const addition of [{role:"host"},{userId:user.id},{email:"bad"},{email:"x\n@example.test"}])expect(trialRequest.safeParse({...body,...addition}).success).toBe(false);
});
it("requires exact Origin for credential-bearing trial mutations",()=>{
  const req=(origin?:string)=>new Request("https://preview.example.test/api/trial",{method:"POST",headers:origin?{origin}:{}});
  expect(sameOriginTrialRequest(req())).toBe(false);
  expect(sameOriginTrialRequest(req("https://evil.example.test"))).toBe(false);
  expect(sameOriginTrialRequest(req("https://preview.example.test"))).toBe(true);
  process.env.APP_ORIGIN="https://public.example.test";
  expect(sameOriginTrialRequest(req("https://public.example.test"))).toBe(true);
});
