import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveDailyIdentity } from "@/lib/daily/authorize-token";
import { encodeVcMemberToken, VC_MEMBER_COOKIE } from "@/lib/virtual-classroom/session-cookie";
import type { VirtualClassroomSessionWithDaily } from "@/lib/daily/session-room";

const fake = vi.hoisted(() => ({ auth: vi.fn(), token: "", student: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (key: string) =>
  key === "wke-vc-member" ? { value: fake.token } : undefined }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: fake.auth } }) }));
vi.mock("@/lib/whiteboard/product/access", () => ({ requireWhiteboardStudent: fake.student }));
vi.mock("@/lib/virtual-classroom/server/access", () => ({ requireVirtualClassroomSessionHost: vi.fn() }));
const session = {
  id:"vcs_AB34CD", joinCode:"AB34CD", liveblocksRoomId:"wke-vc-session-AB34CD", classId:null
} as VirtualClassroomSessionWithDaily;
function membership(userId:string) {
  fake.token=encodeVcMemberToken({sessionId:session.id,joinCode:session.joinCode,roomId:session.liveblocksRoomId,userId,displayName:"Membership",role:"member"});
}
function signedIn(id:string) {
  fake.auth.mockResolvedValue({data:{user:{id,app_metadata:{role:"student"},user_metadata:{display_name:"Student"}}}});
}
beforeEach(()=>{
  vi.clearAllMocks(); process.env.VIRTUAL_CLASSROOM_COOKIE_SECRET="signed-in-only-test";
  expect(VC_MEMBER_COOKIE).toBe("wke-vc-member");
  membership("student-a");signedIn("student-a");
  fake.student.mockResolvedValue({userId:"student-a",displayName:"Student"});
});
describe("standalone classroom signed-in Daily identity",()=>{
  it("rejects a previously minted anonymous guest cookie",async()=>{
    membership("guest-old");fake.auth.mockResolvedValue({data:{user:null}});
    expect(await resolveDailyIdentity(session)).toMatchObject({ok:false,status:401,code:"auth_required"});
  });
  it("rejects a genuine member cookie when the user is signed out",async()=>{
    fake.auth.mockResolvedValue({data:{user:null}});
    expect(await resolveDailyIdentity(session)).toMatchObject({ok:false,status:401});
  });
  it("does not allow an unrelated signed-in account to reuse another member's cookie",async()=>{
    signedIn("student-b");
    expect(await resolveDailyIdentity(session)).toMatchObject({ok:false,status:403});
  });
  it("allows only the matching signed-in member identity",async()=>{
    expect(await resolveDailyIdentity(session)).toMatchObject({ok:true,userId:"student-a",role:"guest"});
  });
  it("still requires class enrollment for scheduled classes",async()=>{
    fake.student.mockRejectedValue(new Error("Not enrolled"));
    expect(await resolveDailyIdentity({...session,classId:"class-a"})).toMatchObject({ok:false,status:403,code:"not_enrolled"});
  });
});

it("uses current native class enrollment and rejects prep/ended identities", async () => {
  const native = {...session,classId:"class-a",classLinkedNativeRealtime:true,status:"active" as const,classPhase:"live" as const};
  expect(await resolveDailyIdentity(native)).toMatchObject({ok:true,userId:"student-a",role:"student"});
  expect(await resolveDailyIdentity({...native,classPhase:"prep"})).toMatchObject({ok:false,status:403});
  expect(await resolveDailyIdentity({...native,status:"ended"})).toMatchObject({ok:false,status:403});
  fake.student.mockRejectedValue(new Error("Enrollment removed"));
  expect(await resolveDailyIdentity(native)).toMatchObject({ok:false,status:403});
});
