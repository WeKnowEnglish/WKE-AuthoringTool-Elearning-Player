import "server-only";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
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
