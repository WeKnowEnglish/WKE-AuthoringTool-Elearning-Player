import {beforeEach,expect,it,vi} from "vitest";
const f=vi.hoisted(()=>({access:vi.fn(),daily:vi.fn(),update:vi.fn(),claim:vi.fn(),enabled:true}));
vi.mock("@/lib/trial-classroom/server",()=>({authorizeTrial:f.access,trialMediaRoomName:(sid:string,generation:number)=>`${sid}-${generation}`,
  getTrial:async()=>null,cleanupTrialMedia:vi.fn(),
  trialDb:()=>({rpc:f.claim,from:()=>({update:()=>({eq:()=>({eq:()=>({eq:f.update})})})})})}));
vi.mock("@/lib/daily/client",()=>({dailyRequest:f.daily}));
vi.mock("@/lib/env/daily-server",()=>({isDailyEnabled:()=>f.enabled}));
vi.mock("@/lib/daily/rate-limit",()=>({allowDailyTokenRequest:async()=>true}));
import {trialMediaToken} from "./media";
const sid="vcs_trial_11111111111111111111111111111111";
const trial={state:"live",generation:2,host_id:"host",media_cleanup_pending:false,expires_at:"2099-01-01T00:00:00Z"};
const send=()=>trialMediaToken(new Request("https://preview.weknowenglish.online/token",{method:"POST",body:"{}"}),sid);
beforeEach(()=>{vi.stubEnv("NATIVE_TRIAL_ENVIRONMENT","preview");vi.stubEnv("APP_ORIGIN","https://preview.weknowenglish.online");vi.clearAllMocks();f.enabled=true;f.claim.mockResolvedValue({data:true});f.update.mockResolvedValue({error:null});f.access.mockResolvedValue({role:"member",userId:"lease",displayName:"Trial family",trial});f.daily.mockImplementation(async(path:string)=>path==="/rooms"?{url:"https://synthetic.daily.test/trial"}:{token:"synthetic-token"});});
it("issues room-specific guest media permissions with expiry/ejection and recording disabled",async()=>{
  expect((await send()).status).toBe(200);
  expect(f.daily).toHaveBeenCalledWith("/rooms",expect.objectContaining({body:expect.objectContaining({privacy:"private",properties:expect.objectContaining({max_participants:2,enable_recording:false,enable_transcription_storage:false,eject_at_room_exp:true})})}));
  expect(f.daily).toHaveBeenCalledWith("/meeting-tokens",expect.objectContaining({body:{properties:expect.objectContaining({room_name:`${sid}-2`,user_id:"lease",is_owner:false,enable_screenshare:false,enable_recording:false,auto_start_transcription:false,eject_at_token_exp:true})}}));
});
it("does not contact Daily for missing, waiting or cleanup-blocked membership",async()=>{
  f.access.mockResolvedValue(null);expect((await send()).status).toBe(403);
  f.access.mockResolvedValue({role:"member",trial:{...trial,state:"waiting"}});expect((await send()).status).toBe(403);
  f.access.mockResolvedValue({role:"member",trial:{...trial,media_cleanup_pending:true}});expect((await send()).status).toBe(503);
  expect(f.daily).not.toHaveBeenCalled();
});
it("keeps the host’s native controls and screen share without Daily recording/transcription admin power",async()=>{
  f.access.mockResolvedValue({role:"host",userId:"host",displayName:"Teacher",trial});
  expect((await send()).status).toBe(200);
  expect(f.daily).toHaveBeenCalledWith("/meeting-tokens",expect.objectContaining({body:{properties:expect.objectContaining({is_owner:false,enable_screenshare:true,
    permissions:{canAdmin:false,canSend:["video","audio","screenVideo","screenAudio"]}})}}));
});
it("discards a provider token if end or reissue wins during the external request",async()=>{
  f.access.mockResolvedValueOnce({role:"member",userId:"lease",displayName:"Trial family",trial}).mockResolvedValueOnce(null);
  const response=await send();expect(response.status).toBe(403);
  expect(JSON.stringify(await response.json())).not.toContain("synthetic-token");
  expect(f.update).not.toHaveBeenCalled();
});
it("exposes a retry message without provider details after provider failure",async()=>{
  f.daily.mockRejectedValue(new Error("provider-internal-detail"));const response=await send();
  expect(response.status).toBe(503);expect(JSON.stringify(await response.json())).not.toContain("provider-internal-detail");
});
it("keeps a persistence outage retryable without contacting the provider",async()=>{
  f.claim.mockResolvedValue({error:{message:"private persistence detail"}});
  const response=await send();expect(response.status).toBe(503);expect(f.daily).not.toHaveBeenCalled();
  expect(JSON.stringify(await response.json())).not.toContain("private persistence detail");
});
