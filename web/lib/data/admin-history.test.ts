import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({gate:vi.fn(),from:vi.fn(),select:vi.fn(),order:vi.fn(),eq:vi.fn(),in:vi.fn(),range:vi.fn()}));
vi.mock("@/lib/admin/admin-context",()=>({requireAdminContext:mocks.gate}));
import { listAdminHistory } from "./admin-history";
beforeEach(()=>{
  vi.resetAllMocks();
  const query={select:mocks.select,order:mocks.order,eq:mocks.eq,in:mocks.in,range:mocks.range};
  for(const method of [mocks.from,mocks.select,mocks.order,mocks.eq,mocks.in])method.mockReturnValue(query);
  mocks.gate.mockResolvedValue({ok:true,ctx:{service:{from:mocks.from}}});
  mocks.range.mockResolvedValue({data:[],error:null});
});
describe("admin history access and paging",()=>{
  it("requires administrator access before any service query",async()=>{
    mocks.gate.mockResolvedValue({ok:false,error:"Admin access required."});
    expect((await listAdminHistory({category:"all",page:1})).ok).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("filters teacher events including legacy requests and uses deterministic pages",async()=>{
    mocks.range.mockResolvedValue({data:Array.from({length:41},(_,id)=>({id:String(id)})),error:null});
    const result=await listAdminHistory({category:"teacher",page:2});
    expect(mocks.in).toHaveBeenCalledWith("target_type",["teacher","teacher_access_request"]);
    expect(mocks.order).toHaveBeenCalledWith("id",{ascending:false});
    expect(mocks.range).toHaveBeenCalledWith(40,80);
    expect(result.ok&&result.events).toHaveLength(40);
    expect(result.ok&&result.hasMore).toBe(true);
  });
  it("filters student events and refuses to disguise database failures as empty history",async()=>{
    mocks.range.mockResolvedValue({data:null,error:{message:"Database failure"}});
    expect((await listAdminHistory({category:"student",page:1})).ok).toBe(false);
    expect(mocks.eq).toHaveBeenCalledWith("target_type","student");
  });
});
