import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getAppRole } from "@/lib/auth/roles";
import { requireWhiteboardStudent, requireWhiteboardTeacher } from "@/lib/whiteboard/product/access";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import { legacyChildIsReadOnly, legacyLiveToolsDisabled } from "@/lib/virtual-classroom/legacy-live-tools";
import { toWhiteboardRoomId } from "@/lib/whiteboard/liveblocks/room-id";

export async function lookupOldWhiteboardRound(code: string) {
  const db = createServiceRoleSupabase();
  if (!db) return null;
  const {data,error} = await db.from("whiteboard_rounds")
    .select("id,liveblocks_room_id,join_code,host_user_id,class_id,session_id,phase,archived_at,prompt_json,background_json")
    .eq("liveblocks_room_id",toWhiteboardRoomId(code.toUpperCase())).maybeSingle();
  if(error) throw new Error("Could not load the historical board.");
  return data;
}

export async function oldWhiteboardIsReadOnly(code: string): Promise<boolean> {
  if (legacyLiveToolsDisabled()) return true;
  const round = await lookupOldWhiteboardRound(code).catch(() => null);
  // A missing durable round is not permitted to create a new room.
  if (!round || round.phase === "ENDED" || round.archived_at) return true;
  if (!round.session_id) return false;
  const session = await getVirtualClassroomSessionById(String(round.session_id)).catch(() => null);
  return !session || session.status !== "active" || legacyChildIsReadOnly(session);
}

/** Cookie-only whiteboard identity was not signed. Current authenticated ownership/enrollment is essential. */
export async function authorizeOldWhiteboardActor(code:string,role:"host"|"player",claimedUserId?:string|null){
  if(await oldWhiteboardIsReadOnly(code))return null;
  const round=await lookupOldWhiteboardRound(code).catch(()=>null);
  const auth=await createClient();
  const {data:{user}}=await auth.auth.getUser();
  if(!round||!user?.id||!getAppRole(user)||(claimedUserId&&claimedUserId!==user.id))return null;
  try{
    if(role==="host"&&getAppRole(user)==="teacher"&&round.host_user_id===user.id){
      if(round.class_id)await requireWhiteboardTeacher(String(round.class_id));
      return user.id;
    }
    if(role==="player"&&getAppRole(user)==="student"&&round.class_id){
      const enrolled=await requireWhiteboardStudent(String(round.class_id));
      if(enrolled.userId===user.id)return user.id;
    }
  }catch{return null}
  return null;
}
