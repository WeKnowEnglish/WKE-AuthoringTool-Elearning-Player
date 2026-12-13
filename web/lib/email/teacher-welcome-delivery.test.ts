import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({create:vi.fn(),reset:vi.fn(),send:vi.fn()}));
vi.mock("@supabase/supabase-js",()=>({createClient:mocks.create}));
vi.mock("@/lib/email/resend",()=>({sendResendEmail:mocks.send}));
import { sendTeacherWelcomeEmail } from "./teacher-welcome";
const input={fullName:"Teacher",email:"teacher@example.test",tier:"light" as const,invitationUrl:"https://weknowenglish.online/auth/confirm?token_hash=private"};
beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv("RESEND_API_KEY","");vi.stubEnv("SUPABASE_URL","https://project.supabase.co");vi.stubEnv("SUPABASE_ANON_KEY","public-key");vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN","https://weknowenglish.online");
  mocks.create.mockReturnValue({auth:{resetPasswordForEmail:mocks.reset}});
  mocks.reset.mockResolvedValue({error:null});
});
afterEach(()=>vi.unstubAllEnvs());
describe("legacy teacher setup email delivery",()=>{
  it("uses configured Auth email without binding the recipient to the admin browser",async()=>{
    expect(await sendTeacherWelcomeEmail(input)).toEqual({ok:true,providerMessageId:null});
    expect(mocks.create).toHaveBeenCalledWith("https://project.supabase.co","public-key",{auth:{flowType:"implicit",persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    expect(mocks.reset).toHaveBeenCalledWith(input.email,{redirectTo:"https://weknowenglish.online/auth/callback?next=%2Fteacher%2Fset-password"});
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("retains the custom welcome email when Resend is configured",async()=>{
    vi.stubEnv("RESEND_API_KEY","configured");mocks.send.mockResolvedValue({ok:true,providerMessageId:"mail-id"});
    expect((await sendTeacherWelcomeEmail(input)).ok).toBe(true);
    expect(mocks.reset).not.toHaveBeenCalled();
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({to:input.email,text:expect.stringContaining(input.invitationUrl)}));
  });
  it("reports provider rejection and network failures without claiming delivery",async()=>{
    mocks.reset.mockResolvedValueOnce({error:{message:"Email rate limit"}});
    expect(await sendTeacherWelcomeEmail(input)).toEqual({ok:false,error:"Email rate limit"});
    mocks.reset.mockRejectedValueOnce(new Error("offline"));
    expect((await sendTeacherWelcomeEmail(input)).ok).toBe(false);
  });
});
