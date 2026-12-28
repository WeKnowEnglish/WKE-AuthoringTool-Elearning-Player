import {beforeEach,describe,expect,it,vi} from "vitest";
import {blankCourse,blankPlannedLesson} from "./model";
const mocked=vi.hoisted(()=>({get:vi.fn(),rpc:vi.fn(),resources:vi.fn()}));
vi.mock("@/lib/course-map/server",()=>({getCourseMap:mocked.get,courseMapContext:async()=>({supabase:{rpc:mocked.rpc},teacherId:"teacher"}),courseResourceOptions:mocked.resources,courseMapError:(e:Error)=>e.message}));
vi.mock("@/lib/data/class-lessons",()=>({getClassLesson:vi.fn()}));
vi.mock("@/lib/grammar-builder/editor/load-poster-module-for-editor",()=>({loadPosterModuleForEditor:vi.fn()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
import {saveQuickCourse} from "@/lib/actions/course-map";
const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const doc=blankCourse("English");
doc.outcomes="Keep";
doc.units=[{id:id(1),title:"Food",outcome:"Keep",archived:false,lessons:[{...blankPlannedLesson("Market"),id:id(2)}]}];
const map={id:id(5),teacherId:"teacher",revision:3,archived:false,document:doc,sourceRevisions:{},updatedAt:""};
beforeEach(()=>{vi.clearAllMocks();mocked.get.mockResolvedValue(map);mocked.rpc.mockResolvedValue({data:null,error:null});mocked.resources.mockResolvedValue([])});
describe("notebook server action",()=>{
 it("rejects stale and archived maps before writing",async()=>{
  expect(await saveQuickCourse({id:map.id,expectedRevision:2,edit:{kind:"rename_course",title:"Changed"}})).toMatchObject({ok:false,error:expect.stringContaining("updated elsewhere")});
  mocked.get.mockResolvedValueOnce({...map,archived:true});expect(await saveQuickCourse({id:map.id,expectedRevision:3,edit:{kind:"rename_course",title:"Changed"}})).toMatchObject({ok:false});expect(mocked.rpc).not.toHaveBeenCalled();
 });
 it("uses canonical revision RPC and keeps all advanced fields",async()=>{
  mocked.get.mockResolvedValueOnce(map).mockResolvedValueOnce({...map,revision:4,document:{...doc,title:"Changed"}});
  expect(await saveQuickCourse({id:map.id,expectedRevision:3,edit:{kind:"rename_course",title:"Changed"}})).toMatchObject({ok:true,course:{title:"Changed",revision:4}});
  expect(mocked.rpc).toHaveBeenCalledWith("save_curriculum_map",expect.objectContaining({p_expected_revision:3,p_document:{...doc,title:"Changed"}}));
 });
 it("rejects resource not returned by the verified owner picker",async()=>{
  expect(await saveQuickCourse({id:map.id,expectedRevision:3,edit:{kind:"attach",unitId:id(1),plannedId:id(2),resourceId:id(3),resourceKind:"activity",sourceId:id(4)}})).toMatchObject({ok:false,error:expect.stringContaining("available saved material")});
  expect(mocked.rpc).not.toHaveBeenCalled();
 });
});
