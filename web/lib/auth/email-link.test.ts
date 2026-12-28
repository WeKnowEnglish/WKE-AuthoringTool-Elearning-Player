import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/auth/callback/route";
import { GET as confirm } from "@/app/auth/confirm/route";
import { emailLinkDestination } from "@/lib/auth/email-link";

const mocks = vi.hoisted(() => ({ exchange: vi.fn(), verify: vi.fn(), create: vi.fn(), cookies: vi.fn() }));
vi.mock("@/lib/env/supabase-server", () => ({ getSupabaseServerEnv: () => ({ url: "https://fixture.invalid", anonKey: "fake" }) }));
vi.mock("@/lib/auth/auth-email-redirect", () => ({ authEmailRedirectOrigin: () => "https://preview.example.invalid" }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.create }));

const request = (params: Record<string,string>) => new Request("http://0.0.0.0:3000/auth/callback?" + new URLSearchParams(params));
const destination = (response: Response) => new URL(response.headers.get("location")!);
beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookies.mockResolvedValue({getAll: () => []});
  mocks.create.mockImplementation((_url,_key,options) => ({
    auth: {
      exchangeCodeForSession: async (code:string) => {const r=await mocks.exchange(code); if(r.data?.session)options.cookies.setAll([{name:"fixture-auth",value:"fixture-session",options:{httpOnly:true,secure:true}}]);return r;},
      verifyOtp: async (input:unknown) => {const r=await mocks.verify(input);if(r.data?.session)options.cookies.setAll([{name:"fixture-auth",value:"fixture-session",options:{httpOnly:true,secure:true}}]);return r;}
    }
  }));
  mocks.exchange.mockResolvedValue({data:{session:{}},error:null});
  mocks.verify.mockResolvedValue({data:{session:{}},error:null});
});

describe("email link entry point", () => {
  it("retains successful same-browser PKCE teacher signup destination", async () => {
    const result=await GET(request({code:"fake-code",next:"/teacher/activity-builder/animals"}));
    expect(mocks.exchange).toHaveBeenCalledWith("fake-code");
    expect(destination(result).pathname).toBe("/teacher/activity-builder/animals");
    expect(result.headers.get("set-cookie")).toContain("fixture-auth=");
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(result.headers.get("referrer-policy")).toBe("no-referrer");
  });
  it("redirects the cross-device PKCE failure with a fixed safe, non-confirming notice", async()=>{
    mocks.exchange.mockResolvedValue({data:{session:null}, error:{message:"PKCE code verifier not found in storage secret-123"}});
    const result=await GET(request({code:"fixture-code",next:"/teacher/activity-builder/animals"}));
    expect(destination(result).searchParams.get("error")).toBe("email_link_signin_browser");
    expect(destination(result).searchParams.get("next")).toBe("/teacher/activity-builder/animals");
    expect(result.headers.get("location")).not.toMatch(/secret-123|fixture-code/);
    expect(result.headers.get("set-cookie")).toBeNull();
  });
  it("keeps recovery failures distinct from signup",async()=>{
    mocks.exchange.mockResolvedValue({data:{session:null},error:{code:"flow_state_not_found"}});
    const result=await GET(request({code:"fake",next:"/teacher/reset-password"}));
    expect(destination(result).searchParams.get("error")).toBe("email_link_recovery_browser");
  });
  it.each(["/teacher/beta","/teacher/activity-builder/animals","/parent/invitations/fixture-only"])("verifies an email token from an empty cookie jar: %s",async(next)=>{
    const result=await GET(request({token_hash:"fake-hash",type:"email",next}));
    expect(mocks.verify).toHaveBeenCalledWith({token_hash:"fake-hash",type:"email"});
    expect(mocks.exchange).not.toHaveBeenCalled();
    expect(destination(result).pathname).toBe(next);
    expect(result.headers.get("location")).not.toContain("fake-hash");
    expect(result.headers.get("set-cookie")).toContain("fixture-auth=");
  });
  it.each(["/teacher/reset-password","/teacher/set-password"])("supports cross-device recovery with the correct purpose: %s",async(next)=>{
    const result=await GET(request({token_hash:"fake-hash",type:"recovery",next}));
    expect(mocks.verify).toHaveBeenCalledWith({token_hash:"fake-hash",type:"recovery"});
    expect(destination(result).pathname).toBe(next);
  });
  it.each([
    {code:"fake",token_hash:"fake",type:"email",next:"/teacher/beta"},
    {token_hash:"fake",type:"email",next:"/teacher/reset-password"},
    {token_hash:"fake",type:"recovery",next:"/parent"},
    {token_hash:"fake",type:"invite",next:"/teacher/beta"},
    {token_hash:"fake",type:"magiclink",next:"/teacher/beta"},
  ])("rejects ambiguous or unexpected token purposes", async(params)=>{
    const result=await GET(request(params));
    expect(destination(result).searchParams.get("error")).toBe("email_link_invalid");
    expect(mocks.verify).not.toHaveBeenCalled();expect(mocks.exchange).not.toHaveBeenCalled();
  });
  it("fails closed on expired token and never echoes provider text",async()=>{
    mocks.verify.mockResolvedValue({data:{session:null},error:{message:"expired confidential-token"}});
    const result=await GET(request({token_hash:"fake",type:"email",next:"/parent"}));
    expect(destination(result).pathname).toBe("/parent/login");
    expect(destination(result).searchParams.get("error")).toBe("email_link_invalid");
    expect(result.headers.get("location")).not.toContain("confidential-token");
  });
  it("does not claim success with no session",async()=>{
    mocks.verify.mockResolvedValue({data:{session:null},error:null});
    expect(destination(await GET(request({token_hash:"fake",type:"email",next:"/teacher/beta"}))).pathname).toBe("/login");
  });
  it("never reflects externally supplied callback error descriptions",async()=>{
    const result=await GET(request({error:"bad",error_description:"private credential",next:"/teacher/beta"}));
    expect(destination(result).searchParams.get("error")).toBe("email_link_invalid");
    expect(result.headers.get("location")).not.toContain("private");
  });
  it("preserves admin implicit bridge and direct invite links",async()=>{
    expect(destination(await GET(request({next:"/teacher/set-password"}))).pathname).toBe("/auth/email");
    const result=await confirm(request({token_hash:"fixture",type:"invite",next:"/teacher/set-password"}));
    expect(mocks.verify).toHaveBeenCalledWith({token_hash:"fixture",type:"invite"});
    expect(destination(result).pathname).toBe("/teacher/set-password");
  });
  it.each(["//evil.invalid","/\\evil.invalid","/parent/../teacher/admin","/parent/%2e%2e/teacher/admin","/parent/%5cevil","https://evil.invalid","/teacher/admin"])("rejects unsafe destination %s",path=>{
    expect(emailLinkDestination(path)).toBe("/teacher/beta");
  });
  it("normalizes the existing admin invite route to setup rather than an arbitrary next",async()=>{
    const result=await confirm(request({token_hash:"fake",type:"recovery",next:"/\\evil.invalid"}));
    expect(destination(result).origin).toBe("https://preview.example.invalid");
    expect(destination(result).pathname).toBe("/teacher/set-password");
  });
});
