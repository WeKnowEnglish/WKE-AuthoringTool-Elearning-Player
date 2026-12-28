import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { serializeAttribution, TRAFFIC_ATTR_COOKIE, TRAFFIC_ATTR_PING_COOKIE, type TrafficAttribution } from "./attribution";
import { SEASONAL_ROUTES } from "@/lib/lesson-plans/seasonal-printables";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";

const state = vi.hoisted(()=>({ value: "", insert: vi.fn(), abort: vi.fn(), rate: vi.fn() }));
vi.mock("next/headers",()=>({cookies:async()=>({get:(key:string)=>key==="wke_attr" ? {value:state.value} : undefined})}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:()=>({from:()=>({insert:state.insert})})}));
vi.mock("@/lib/rate-limit/memory",()=>({rateLimitAllow:state.rate}));
import { POST } from "@/app/api/traffic/arrival/route";

function setLanding(path:string,source:string|null=null) {
  const attr: TrafficAttribution = {
    visitorId:"11111111-1111-4111-8111-111111111111",
    landingPath:path,referrerHost:"m.facebook.com",utmSource:source,utmMedium:"social",utmCampaign:"winter",
    utmContent:"unused",utmTerm:"not stored",capturedAt:"2026-12-28T10:00:00Z",
  };
  state.value=serializeAttribution(attr);
}
const request=(host="weknowenglish.online",extra:Record<string,string>={}) => new Request(`https://${host}/api/traffic/arrival`,{method:"POST",headers:{origin:`https://${host}`,"sec-fetch-site":"same-origin","user-agent":"Mozilla/5.0 Chrome/120",...extra}});
describe("public arrival endpoint",()=>{
  beforeEach(()=>{
    vi.clearAllMocks(); state.value = ""; state.rate.mockReturnValue(true);
    state.abort.mockResolvedValue({error:null});state.insert.mockReturnValue({abortSignal:state.abort});
    vi.spyOn(console,"warn").mockImplementation(()=>{});
  });
  afterEach(()=>vi.restoreAllMocks());
  it("covers every released seasonal route and public digital pack practice route",async()=>{
    const paths=[...SEASONAL_ROUTES,...Object.values(COMMUNICATION_PACKS).map(x=>x.practicePath),"/resources/daily-routines/morning-routines","/resources/daily-routines/a-day-in-my-life","/resources/school-things/borrow-and-return","/parents","/parents/teachers"];
    for(const path of paths) {
      setLanding(path);
      const response=await POST(request());
      expect(response.status).toBe(204);
      expect(response.cookies.get(TRAFFIC_ATTR_PING_COOKIE)?.value).toBe("");
      expect(state.insert).toHaveBeenLastCalledWith(expect.objectContaining({landing_path:path,environment:"production",traffic_kind:"browser_observed"}));
    }
    expect(state.insert).toHaveBeenCalledTimes(paths.length);
  });
  it("isolates QA/preview and ignores non-public, private and cross-site entries",async()=>{
    setLanding("/resources","funnel_qa");await POST(request());expect(state.insert).toHaveBeenLastCalledWith(expect.objectContaining({environment:"qa"}));
    setLanding("/resources");await POST(request("preview.weknowenglish.online"));expect(state.insert).toHaveBeenLastCalledWith(expect.objectContaining({environment:"preview"}));
    for(const path of ["/primary","/parent/invitations/token","/teacher/classes/id","/resources/not-published"]) {setLanding(path);await POST(request());}
    setLanding("/");await POST(request("weknowenglish.online",{"sec-fetch-site":"cross-site"}));
    expect(state.insert).toHaveBeenCalledTimes(2);
  });
  it("remains fail-open without falling back to unclassified records",async()=>{
    setLanding("/");
    state.abort.mockResolvedValueOnce({error:{code:"PGRST204"}});
    expect((await POST(request())).status).toBe(204);
    expect(state.insert).toHaveBeenCalledTimes(1);
    state.abort.mockRejectedValueOnce(new Error("offline"));
    expect((await POST(request())).status).toBe(204);
    expect(state.insert).toHaveBeenCalledTimes(2);
  });
});
