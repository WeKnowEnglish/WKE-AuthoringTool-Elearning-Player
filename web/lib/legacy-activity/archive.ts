import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { getAppRole, canHostLive } from "@/lib/auth/roles";
import { authorizeClassroomActivity } from "@/lib/virtual-classroom/server/activity-access";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import { getDocumentRoundById } from "@/lib/document-activity/server/persistence";
import { getWordCardRoundByJoinCode } from "@/lib/word-cards/server/persistence";
import { lookupOldWhiteboardRound } from "@/lib/whiteboard/server/legacy-round-access";
import { legacyChildIsReadOnly, legacyLiveToolsDisabled } from "@/lib/virtual-classroom/legacy-live-tools";

export type LegacyActivityKind = "document" | "word_cards" | "whiteboard";
export const ARCHIVE_PAGE_SIZE = 40;
export type ArchiveRow = {
  id: string; owner_type: string; owner_id: string; revision: number; submitted_at: string;
  contributor_ids?: string[]; plain_text?: string; content_json?: unknown; word_count?: number;
  assigned_word?: string; definition?: string; example_sentence?: string; drawing_json?: unknown;
  document_json?: unknown; preview_data_url?: string | null; preview_path?: string | null; board_id?: string;
};
export type ArchiveResult =
  | { kind: "sign-in" | "unavailable" | "denied" | "missing" | "live" }
  | { kind: "archive"; activityKind: LegacyActivityKind; title: string; id: string; role:"teacher"|"student"; page:number; hasMore:boolean; rows:ArchiveRow[]; background?:unknown };

export function parseArchivePage(value: unknown) {
  const n = typeof value === "string" && /^\d{1,5}$/.test(value) ? Number(value) : 1;
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function legacyArchivePath(kind:LegacyActivityKind,id:string) {
  return `/api/legacy-activity-archive/${kind}/${encodeURIComponent(id)}`;
}

/** All archive data comes from saved submissions; no live provider reads or writes. */
export async function loadLegacyArchive(input:{kind:LegacyActivityKind; id:string; page?:number; forceArchive?:boolean; boardId?:string}):Promise<ArchiveResult> {
  if (!input.id || input.id.length>180 || !/^[a-zA-Z0-9_-]+$/.test(input.id)) return {kind:"missing"};
  const auth=await createClient();
  const {data:{user},error}=await auth.auth.getUser();
  const role=getAppRole(user);
  if(error || !user?.id || !role) return {kind:"sign-in"};
  // Interpolation into PostgREST filters is restricted to genuine UUID-shaped Auth identity.
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(user.id)) return {kind:"denied"};
  const db=createServiceRoleSupabase();
  if(!db) return {kind:"unavailable"};
  try {
    let roundId:string, classId:string|null, creator:string, active:boolean, forceReadOnly:boolean, title:string;
    let memberLiveAccess=false;
    let background:unknown;
    switch(input.kind){
      case "document":
      case "word_cards":{
        const round=input.kind==="document" ? await getDocumentRoundById(input.id):await getWordCardRoundByJoinCode(input.id);
        if(!round)return {kind:"missing"};
        const session=await getVirtualClassroomSessionById(round.sessionId);
        if(!session || round.createdBy!==session.createdBy) return {kind:"denied"};
        roundId=round.id; classId=session.classId; creator=round.createdBy;
        active=session.status==="active" && !session.endedAt && round.phase!=="completed";
        forceReadOnly=legacyChildIsReadOnly(session);
        if(active&&!session.classId&&role==="student") memberLiveAccess=Boolean(await authorizeClassroomActivity({session,round}));
        const settings=round.settings as {prompt?:{title?:unknown}}|null;
        title=typeof settings?.prompt?.title==="string" ? settings.prompt.title : input.kind==="document"?"Saved writing":"Saved word cards";
        break;
      }
      case "whiteboard":{
        const round=await lookupOldWhiteboardRound(input.id);
        if(!round)return {kind:"missing"};
        roundId=String(round.id);classId=typeof round.class_id==="string"?round.class_id:null;creator=String(round.host_user_id);
        const session=round.session_id ? await getVirtualClassroomSessionById(String(round.session_id)):null;
        if(round.session_id && (!session || session.createdBy!==creator || session.classId!==classId))return {kind:"denied"};
        active=round.phase!=="ENDED"&&!round.archived_at&&(!round.session_id || session?.status==="active");
        forceReadOnly=session?legacyChildIsReadOnly(session):legacyLiveToolsDisabled();
        background=round.background_json;
        const prompt=round.prompt_json as {title?:unknown}|null;
        title=typeof prompt?.title==="string"?prompt.title:"Saved whiteboard";
        break;
      }
      default:return {kind:"missing"};
    }
    if(role==="teacher"){
      if(creator!==user.id)return {kind:"denied"};
      if(classId){
        const {data,error}=await db.from("teacher_classes").select("id").eq("id",classId).eq("teacher_id",user.id).maybeSingle();
        if(error || !data)return {kind:"denied"};
      }
    } else if(classId){
      const {data,error}=await db.from("class_enrollments").select("student_id").eq("class_id",classId).eq("student_id",user.id).maybeSingle();
      if(error || !data)return {kind:"denied"};
    }
    // Live compatibility path only for active, unretired history; no new guest entry.
    if(active && !forceReadOnly && !input.forceArchive && (role==="teacher"?canHostLive(user):Boolean(classId)||memberLiveAccess)) return {kind:"live"};

    const config={
      document:{table:"document_submissions",select:"id,owner_type,owner_id,contributor_ids,revision,submitted_at,plain_text,word_count,content_json",contributors:true},
      word_cards:{table:"word_card_submissions",select:"id,owner_type,owner_id,revision,submitted_at,assigned_word,definition,example_sentence,drawing_json",contributors:false},
      whiteboard:{table:"whiteboard_submissions",select:"id,owner_type,owner_id,contributor_ids,revision,submitted_at,board_id,document_json,preview_data_url,preview_path",contributors:true},
    }[input.kind];
    const page=input.page??1;
    let query=db.from(config.table).select(config.select).eq("round_id",roundId);
    if(input.boardId&&input.kind==="whiteboard") query=query.eq("board_id",input.boardId);
    if(role==="student"){
      if(config.contributors) query=query.or(`and(owner_type.eq.student,owner_id.eq.${user.id}),contributor_ids.cs.{${user.id}}`);
      else query=query.eq("owner_type","student").eq("owner_id",user.id);
    }
    const start=(page-1)*ARCHIVE_PAGE_SIZE;
    const {data,error}=await query.order("submitted_at",{ascending:false}).order("id",{ascending:true}).range(start,start+ARCHIVE_PAGE_SIZE);
    if(error || !data)return {kind:"unavailable"};
    // Defense in depth: verify ownership/contribution even if a query is misconfigured.
    const rows=(data as unknown as ArchiveRow[]).filter(row=>role==="teacher" || (row.owner_type==="student"&&row.owner_id===user.id) || (config.contributors&&row.contributor_ids?.includes(user.id)));
    if(role==="student"&&!classId&&!memberLiveAccess&&!rows.length)return {kind:"denied"};
    const safeRows=rows.slice(0,ARCHIVE_PAGE_SIZE).map((row,i)=>role==="teacher"?row:{
      ...row,id:`saved-${start+i+1}`,owner_id:row.owner_id===user.id?user.id:"",
      contributor_ids:row.contributor_ids?.filter(uid=>uid===user.id),
    });
    return {kind:"archive",activityKind:input.kind,title:title.slice(0,180),id:input.id,role,page,hasMore:rows.length>ARCHIVE_PAGE_SIZE,rows:safeRows,background};
  } catch { return {kind:"unavailable"}; }
}
