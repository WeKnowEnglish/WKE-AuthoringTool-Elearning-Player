import {beforeEach,expect,it,vi} from "vitest";
const f=vi.hoisted(()=>({eq:vi.fn(),is:vi.fn(),or:vi.fn(),insert:vi.fn(),update:vi.fn(),select:vi.fn(),order:vi.fn(),limit:vi.fn(),maybeSingle:vi.fn()}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:()=>({from:()=>f})}));
import {createVirtualClassroomSession,getActiveVirtualClassroomForClass} from "./session";
beforeEach(()=>{vi.resetAllMocks();for(const key of ["eq","is","or","update","select","order","limit"] as const)f[key].mockReturnValue(f);f.insert.mockResolvedValue({error:null});f.maybeSingle.mockResolvedValue({data:null});});
const common={id:"vcs_TEST",classId:null,joinCode:"ABC234",liveblocksRoomId:"historical-identifier",title:"Synthetic",createdBy:"teacher"};
it("never inserts an unmarked old session or transport-mismatched session",async()=>{
 await expect(createVirtualClassroomSession(common)).rejects.toThrow("Only new native");
 await expect(createVirtualClassroomSession({...common,classId:"class",standaloneNativeRealtime:true})).rejects.toThrow("Only new native");
 expect(f.update).not.toHaveBeenCalled();expect(f.insert).not.toHaveBeenCalled();
});
it("new class room replacement updates only native-marked prior rooms",async()=>{
 await createVirtualClassroomSession({...common,classId:"class",classLinkedNativeRealtime:true});
 expect(f.eq).toHaveBeenCalledWith("class_linked_native_realtime",true);expect(f.insert).toHaveBeenCalledWith(expect.objectContaining({class_linked_native_realtime:true}));
});
it("new standalone replacement updates only marked standalone rooms",async()=>{
 await createVirtualClassroomSession({...common,standaloneNativeRealtime:true});
 expect(f.eq).toHaveBeenCalledWith("standalone_native_realtime",true);expect(f.insert).toHaveBeenCalledWith(expect.objectContaining({standalone_native_realtime:true}));
});
it("active-class directory retains Beta rows and excludes retired outer rows",async()=>{
 await getActiveVirtualClassroomForClass("class");expect(f.or).toHaveBeenCalledWith("class_linked_native_realtime.eq.true,and(join_code.is.null,liveblocks_room_id.is.null)");
});
