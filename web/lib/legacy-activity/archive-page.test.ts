import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {beforeEach,expect,it,vi} from "vitest";
const f=vi.hoisted(()=>({load:vi.fn(),draft:vi.fn()}));
vi.mock("next/link",()=>({default:({children,...props}:any)=>createElement("a",props,children)}));
vi.mock("@/lib/legacy-activity/archive",()=>({loadLegacyArchive:f.load,legacyArchivePath:()=>"/api/history",parseArchivePage:()=>1}));
vi.mock("@/lib/whiteboard/server/legacy-draft-export",()=>({readOldLiveWhiteboardDraft:f.draft}));
vi.mock("@/lib/whiteboard/server/render-preview",()=>({renderBoardPng:vi.fn()}));
import {LegacyActivityPage} from "@/components/legacy-activity/LegacyActivityPage";
import {GET as exportBoard} from "@/app/api/whiteboard/[sessionId]/export/route";
const archive={kind:"archive",activityKind:"document",title:"Historical essay",role:"teacher",id:"round",page:1,hasMore:false,rows:[]};
const args={kind:"document" as const,id:"round",legacy:createElement("div",null,"Liveblocks editor")};
beforeEach(()=>{vi.resetAllMocks();f.load.mockResolvedValue(archive)});
it("distinguishes no saved artifact from one, and never mounts live editor in archive",async()=>{
 let html=renderToStaticMarkup(await LegacyActivityPage(args));
 expect(html).toContain("No saved submission snapshots");expect(html).not.toContain("Liveblocks editor");expect(html).not.toContain("Download saved snapshots");
 f.load.mockResolvedValue({...archive,rows:[{id:"r",owner_type:"student",revision:2,submitted_at:"2026-12-28",plain_text:"Saved essay"}]});
 html=renderToStaticMarkup(await LegacyActivityPage(args));
 expect(html).toContain("Saved essay");expect(html).toContain("Download saved snapshots");expect(html).not.toContain("Liveblocks editor");
});
it("allows previously active compatibility view when explicitly selected",async()=>{
 f.load.mockResolvedValue({kind:"live"});
 expect(renderToStaticMarkup(await LegacyActivityPage(args))).toContain("Liveblocks editor");
});
it("exports authorized saved boards with no provider adapter",async()=>{
 f.load.mockResolvedValue({...archive,activityKind:"whiteboard",rows:[{id:"r",board_id:"board1",document_json:{elements:[{type:"text",text:"Saved!",fontSize:22,x:10,y:10,color:"#000000"}]}}]});
 const r=await exportBoard(new Request("https://fixture.test?boardId=board1&format=svg"),{params:Promise.resolve({sessionId:"ABC234"})});
 expect(r.status).toBe(200);expect(await r.text()).toContain("Saved!");expect(f.draft).not.toHaveBeenCalled();expect(r.headers.get("Cache-Control")).toContain("no-store");
});
it("fails closed if neither saved snapshot nor authorized active draft exists",async()=>{
 f.draft.mockResolvedValue(null);
 expect((await exportBoard(new Request("https://fixture.test?boardId=board1&format=svg"),{params:Promise.resolve({sessionId:"ABC234"})})).status).toBe(404);
 f.load.mockResolvedValue({kind:"denied"});f.draft.mockClear();
 expect((await exportBoard(new Request("https://fixture.test?boardId=board1&format=svg"),{params:Promise.resolve({sessionId:"ABC234"})})).status).toBe(404);
 expect(f.draft).not.toHaveBeenCalled();
});
