import { afterEach, beforeEach, expect, it, vi } from "vitest";
const fx=vi.hoisted(()=>({
 auth:vi.fn(), doc:vi.fn(), card:vi.fn(), board:vi.fn(), session:vi.fn(),
 query:vi.fn(), enroll:true, rows:[] as any[], filters:[] as unknown[][],
}));
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:fx.auth}})}));
vi.mock("@/lib/document-activity/server/persistence",()=>({getDocumentRoundById:fx.doc}));
vi.mock("@/lib/word-cards/server/persistence",()=>({getWordCardRoundByJoinCode:fx.card}));
vi.mock("@/lib/whiteboard/server/legacy-round-access",()=>({lookupOldWhiteboardRound:fx.board}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({getVirtualClassroomSessionById:fx.session}));
vi.mock("@/lib/virtual-classroom/server/activity-access",()=>({authorizeClassroomActivity:async()=>null}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:()=>({from:(table:string)=>{
  fx.filters.push([table]);
  const chain={
    select:(value:string)=>{fx.filters.push(["select",value]);return chain;},
    eq:(...args:unknown[])=>{fx.filters.push(["eq",...args]);return chain;},
    or:(value:string)=>{fx.filters.push(["or",value]);return chain;},
    order:()=>chain,
    maybeSingle:async()=>({data:fx.enroll?{id:"class-a",student_id:"learner"}:null,error:null}),
    range:async()=>({data:fx.rows,error:null}),
  };
  return chain;
}})}));
import {loadLegacyArchive} from "./archive";
import {safeArchivedBoard} from "./safe-board-render";
import {boardToSvgString} from "@/lib/whiteboard/svg-export";
const teacher="10000000-0000-4000-8000-000000000001", learner="10000000-0000-4000-8000-000000000002", outsider="10000000-0000-4000-8000-000000000003";
function account(id:string,role:"student"|"teacher"){fx.auth.mockResolvedValue({data:{user:{id,app_metadata:{role,teacher_tier:"plus"}}},error:null})}
const docRound={id:"round1",sessionId:"vcs_ABC123",createdBy:teacher,phase:"completed",settings:{prompt:{title:"Writing"}}};
const oldSession={id:"vcs_ABC123",status:"ended",createdBy:teacher,classId:"class-a"};
const own={id:"s1",owner_type:"student",owner_id:learner,contributor_ids:[learner],plain_text:"My text",revision:1,submitted_at:"2026-12-28"};
const other={id:"s2",owner_type:"student",owner_id:outsider,contributor_ids:[outsider],plain_text:"Private text",revision:1,submitted_at:"2026-12-28"};
beforeEach(()=>{
 vi.resetAllMocks();vi.stubEnv("NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED","false");
 account(teacher,"teacher");fx.doc.mockResolvedValue(docRound);fx.card.mockResolvedValue({...docRound,id:"c1"});
 fx.board.mockResolvedValue({id:"b1",host_user_id:teacher,class_id:"class-a",session_id:"vcs_ABC123",phase:"ENDED",prompt_json:{title:"Board"}});
 fx.session.mockResolvedValue(oldSession);fx.enroll=true;fx.filters=[];fx.rows=[own,other];
});
afterEach(()=>vi.unstubAllEnvs());
it("signed-in creating teacher can read archived writing without live provider",async()=>{
 const a=await loadLegacyArchive({kind:"document",id:"round1"});
 expect(a).toMatchObject({kind:"archive",rows:[own,other]});
});
it("denies signed-out and unrelated teachers",async()=>{
 fx.auth.mockResolvedValue({data:{user:null}});expect((await loadLegacyArchive({kind:"document",id:"round1"})).kind).toBe("sign-in");
 expect(fx.doc).not.toHaveBeenCalled();
 account(outsider,"teacher");expect((await loadLegacyArchive({kind:"document",id:"round1"})).kind).toBe("denied");
});
it("student can see only personally owned/contributed documents, and enrollment removal denies",async()=>{
 account(learner,"student");
 const result=await loadLegacyArchive({kind:"document",id:"round1"});
 expect(result).toMatchObject({kind:"archive",rows:[{plain_text:"My text",owner_id:learner}]});
 expect(JSON.stringify(result)).not.toContain("Private text");
 expect(fx.filters.some(x=>x[0]==="or")).toBe(true);
 fx.enroll=false;expect((await loadLegacyArchive({kind:"document",id:"round1"})).kind).toBe("denied");
});
it("word-card archive never releases another learner's or an unverified group card",async()=>{
 account(learner,"student");fx.rows=[own,other,{...other,owner_type:"group",contributor_ids:[learner]}];
 const result=await loadLegacyArchive({kind:"word_cards",id:"ABC123"});
 expect(result).toMatchObject({kind:"archive",rows:[{owner_id:learner}]});
 expect(JSON.stringify(result)).not.toContain("Private text");
 expect(fx.filters).toContainEqual(["eq","owner_type","student"]);
});
it("keeps active compatibility resume when off; native or archive-only uses saved snapshots",async()=>{
 fx.doc.mockResolvedValue({...docRound,phase:"active"});fx.session.mockResolvedValue({...oldSession,status:"active"});
 expect((await loadLegacyArchive({kind:"document",id:"round1"})).kind).toBe("live");
 expect((await loadLegacyArchive({kind:"document",id:"round1",forceArchive:true})).kind).toBe("archive");
 fx.session.mockResolvedValue({...oldSession,status:"active",classLinkedNativeRealtime:true});
 expect((await loadLegacyArchive({kind:"document",id:"round1"})).kind).toBe("archive");
 fx.session.mockResolvedValue({...oldSession,status:"active",classLinkedNativeRealtime:false});
 vi.stubEnv("NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED","true");fx.rows=[];
 expect(await loadLegacyArchive({kind:"document",id:"round1"})).toMatchObject({kind:"archive",rows:[]});
});
it("does not expose private historical board content to another student; renders only safe snapshot fields",async()=>{
 account(learner,"student");
 fx.rows=[{...own,board_id:"board1",document_json:{elements:[{type:"text",text:"Saved",x:5,y:5,fontSize:18,color:"#000000"}]}},{...other,board_id:"board2"}];
 expect(await loadLegacyArchive({kind:"whiteboard",id:"ABC123",boardId:"board1",forceArchive:true})).toMatchObject({kind:"archive",rows:[{board_id:"board1"}]});
 expect(fx.filters).toContainEqual(["eq","board_id","board1"]);
 const safe=safeArchivedBoard({elements:[{type:"text",text:"<script>alert(1)</script>",x:'1" onclick="bad',y:2,color:'url(https://example.invalid)',fontSize:22},{type:"image",url:"https://example.invalid/secret"}]},null)!;
 const svg=boardToSvgString({elements:safe.document.elements});
 expect(svg).not.toContain("<script>");expect(svg).not.toContain("onclick");expect(svg).not.toContain("example.invalid");
});
