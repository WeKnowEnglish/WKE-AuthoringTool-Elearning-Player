import "server-only";
import { oldWhiteboardIsReadOnly, authorizeOldWhiteboardActor } from "@/lib/whiteboard/server/legacy-round-access";
import { toWhiteboardRoomId } from "@/lib/whiteboard/liveblocks/room-id";

function record(v:unknown):Record<string,unknown>|null{return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null}

/** Teacher or current owning student can export an active legacy draft while draining old rooms.
 * Never creates a token, mutates storage, or accesses a retired/native parent. */
export async function readOldLiveWhiteboardDraft(code:string,boardId:string){
  if(await oldWhiteboardIsReadOnly(code))return null;
  const teacher=await authorizeOldWhiteboardActor(code,"host");
  const student=teacher?null:await authorizeOldWhiteboardActor(code,"player");
  if(!teacher&&!student)return null;
  const {getLiveblocksServerClient}=await import("@/lib/liveblocks/server-client");
  const raw=await getLiveblocksServerClient().getStorageDocument(toWhiteboardRoomId(code.toUpperCase()),"json");
  const root=record(raw);const data=record(root?.data)??root;
  const board=record(record(data?.boards)?.[boardId]);
  if(!board || (student && (board.ownerType!=="student"||board.ownerId!==student)))return null;
  const elements=record(board.elements)??{};
  const order=Array.isArray(board.zOrder)?board.zOrder.filter((id):id is string=>typeof id==="string"):[];
  const ordered=order.map(id=>elements[id]).filter(Boolean);
  for(const [id,el] of Object.entries(elements)){if(!order.includes(id))ordered.push(el);}
  return {document:{...board,elements:ordered},background:record(data?.runtime)?.background};
}
