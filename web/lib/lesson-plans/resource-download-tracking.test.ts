import { beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({record:vi.fn().mockResolvedValue(undefined), conversion:vi.fn().mockResolvedValue(undefined), lead:vi.fn().mockResolvedValue({stored:true}), contact:vi.fn().mockResolvedValue({ok:true}), resolve:vi.fn()}));
vi.mock("@/lib/lesson-plans/record-download-event",()=>({recordResourceDownloadEvent:mock.record}));
vi.mock("@/lib/traffic/record-conversion",()=>({conversionContext:async()=>null,recordConversion:mock.conversion}));
vi.mock("@/lib/traffic/read-attribution",()=>({readTrafficAttribution:async()=>null}));
vi.mock("@/lib/lesson-plans/resolve-mini-series-download",()=>({resolveMiniSeriesDownload:mock.resolve}));
vi.mock("@/lib/lesson-plans/record-download-lead",()=>({recordResourceDownloadLead:mock.lead}));
vi.mock("@/lib/leads/record-adult-contact",()=>({captureAdultContactLead:mock.contact}));
import { GET, HEAD } from "@/app/api/resources/mini-series/download/route";
import { POST } from "@/app/api/resources/mini-series/request/route";
import { createResourceDownloadToken } from "./download-token";
describe("gated resource tracking", () => {
  beforeEach(()=>vi.clearAllMocks());
  it("records a single successful file response, not each unlock or HEAD",async()=>{
    mock.resolve.mockResolvedValue({filename:"library.zip",contentType:"application/zip",body:Buffer.from("file")});
    const token=createResourceDownloadToken("teacher@example.test");
    const request=new Request("http://localhost/api/resources/mini-series/download?"+new URLSearchParams({resource:"library",token}));
    const response=await GET(request);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("file");
    expect(mock.record).toHaveBeenCalledTimes(1);
    expect(mock.record).toHaveBeenCalledWith(expect.objectContaining({resourceId:"library",byteSize:4,status:"success"}),request);
    expect((await HEAD(new Request(request.url,{method:"HEAD"}))).status).toBe(200);
    expect(mock.record).toHaveBeenCalledTimes(1);
  });
  it("records expired and unknown attempts without arbitrary resource ids",async()=>{
    const request=new Request("http://localhost/api/resources/mini-series/download?resource=private%40example.test");
    expect((await GET(request)).status).toBe(401);
    expect(mock.record).toHaveBeenCalledWith(expect.objectContaining({resourceId:"unknown",status:"unauthorized"}),request);
  });
  it("separates server unlock success/failure from file delivery",async()=>{
    const unlock=(email:string)=>POST(new Request("http://localhost/api/resources/mini-series/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})}));
    expect((await unlock("bad")).status).toBe(400);
    expect(mock.conversion).toHaveBeenCalledWith("download_unlock_failed",null);
    const success=await unlock("teacher@example.test");
    expect(success.status).toBe(200);
    expect((await success.json()).token).toBeTruthy();
    expect(mock.conversion).toHaveBeenCalledWith("download_unlock_succeeded",null);
    expect(mock.contact).not.toHaveBeenCalled();
    expect(mock.record).not.toHaveBeenCalled();
  });
  it("keeps optional contact consent separate and does not block downloads if it fails",async()=>{
    mock.contact.mockResolvedValueOnce({ok:false,status:503});
    const input = {email:"teacher@example.test",contactConsent:true,sourcePage:"/resources/daily-routines"};
    const response = await POST(new Request("https://preview.weknowenglish.online/api/resources/mini-series/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)}));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({contactSaved:false,token:expect.any(String)});
    expect(mock.lead).toHaveBeenCalledWith(expect.objectContaining({email:input.email,environment:"preview"}));
    expect(mock.contact).toHaveBeenCalledWith(expect.any(Request),{email:input.email,purpose:"teacher_beta",placement:"resource_unlock",consent:true});
  });
});
