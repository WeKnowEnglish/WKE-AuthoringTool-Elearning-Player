import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({find:vi.fn(),generate:vi.fn(),create:vi.fn(),update:vi.fn(),upsert:vi.fn()}));
vi.mock("@/lib/admin/admin-context",()=>({findAuthUserByEmail:mocks.find}));
import { prepareTeacherInvitation } from "./teacher-invitation";
const service={auth:{admin:{generateLink:mocks.generate,createUser:mocks.create,updateUserById:mocks.update}},from:()=>({upsert:mocks.upsert})};
const input={email:"teacher@example.test",fullName:"Teacher",tier:"light" as const};
const existing={id:"teacher",email:input.email,app_metadata:{role:"teacher",must_change_password:true,teacher_access_status:"approved",teacher_tier:"light"}};
beforeEach(()=>{
  vi.resetAllMocks();vi.stubEnv("RESEND_API_KEY","");
  mocks.find.mockResolvedValue(existing);mocks.update.mockResolvedValue({error:null});mocks.upsert.mockResolvedValue({error:null});
});
afterEach(()=>vi.unstubAllEnvs());
describe("teacher invitation preparation",()=>{
  it("does not generate an extra token before Auth sends an existing invitation",async()=>{
    const r=await prepareTeacherInvitation(service as never,input);
    expect(r.ok).toBe(true);expect(mocks.generate).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith("teacher",{app_metadata:expect.objectContaining({role:"teacher",must_change_password:true,teacher_access_status:"approved"})});
    expect(mocks.update.mock.calls[0][1]).not.toHaveProperty("password");
  });
  it("creates an unconfirmed teacher without a generated password for Auth delivery",async()=>{
    mocks.find.mockResolvedValue(null);mocks.create.mockResolvedValue({data:{user:existing},error:null});
    expect((await prepareTeacherInvitation(service as never,input)).ok).toBe(true);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({email:input.email,email_confirm:false,app_metadata:expect.objectContaining({role:"teacher",admin:false,must_change_password:true})}));
    expect(mocks.create.mock.calls[0][0]).not.toHaveProperty("password");expect(mocks.generate).not.toHaveBeenCalled();
  });
  it("generates the existing secure first-party link when using Resend",async()=>{
    vi.stubEnv("RESEND_API_KEY","configured");
    mocks.generate.mockResolvedValue({data:{user:existing,properties:{hashed_token:"private-hash"}},error:null});
    const r=await prepareTeacherInvitation(service as never,input);
    expect(r.ok&&r.invitationUrl).toContain("/auth/confirm?token_hash=private-hash");
    expect(mocks.generate).toHaveBeenCalledWith({type:"recovery",email:input.email});
  });
  it("does not restart induction for an already-set-up account on resend",async()=>{
    mocks.find.mockResolvedValue({...existing,app_metadata:{...existing.app_metadata,must_change_password:false}});
    expect((await prepareTeacherInvitation(service as never,{...input,requireIncompleteSetup:true})).ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();expect(mocks.generate).not.toHaveBeenCalled();
  });
});
