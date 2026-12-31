import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import "server-only";
import { NextResponse } from "next/server";
import { dailyRequest } from "@/lib/daily/client";
import { DailyApiError } from "@/lib/daily/types";
import { isDailyEnabled } from "@/lib/env/daily-server";
import { authorizeTrial, cleanupTrialMedia, getTrial, trialDb, trialMediaRoomName } from "./server";
import { allowDailyTokenRequest } from "@/lib/daily/rate-limit";

/** Separate native media adapter: private generation-specific room; no Auth-user FK. */
export async function trialMediaToken(request:Request,sessionId:string) {
  const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
  if(!isDailyEnabled())return reply({error:"Video is unavailable",code:"daily_disabled"},503);
  const access=await authorizeTrial(sessionId);
  if(!access || access.role==="member"&&access.trial.state!=="live")return reply({error:"Trial admission required"},403);
  const trial=access.trial;
  if(!(await allowDailyTokenRequest(access.userId,sessionId)))return reply({error:"Please retry shortly",code:"rate_limited"},429);
  if(trial.media_cleanup_pending)return reply({error:"The teacher is resetting video. Please retry.",code:"room_missing"},503);
  const name=trialMediaRoomName(sessionId,trial.generation);
  const exp=Math.floor(Date.parse(trial.expires_at)/1000);
  const claim=await trialDb().rpc("claim_trial_media",{p_environment:requireTrialEnvironment(),p_session:sessionId,p_generation:trial.generation,p_release:false});
  if(claim.error)return reply({error:"Video is temporarily unavailable. Please retry.",code:"daily_api_error"},503);
  if(!claim.data)return reply({error:"Trial access ended or video is resetting"},403);
  try {
    let room:{url?:string};
    try {
      room=await dailyRequest("/rooms",{method:"POST",timeoutMs:15000,body:{name,privacy:"private",properties:{
        exp,eject_at_room_exp:true,max_participants:2,enable_chat:false,enable_recording:false,
        enable_transcription_storage:false,start_audio_off:true,start_video_off:false,
        sfu_switchover:0,enable_adaptive_simulcast:true,enforce_unique_user_ids:true,enable_knocking:false,
      }}});
    }catch(error){
      if(!(error instanceof DailyApiError && error.status===400))throw error;
      room=await dailyRequest(`/rooms/${name}`,{timeoutMs:15000});
    }
    if(!room.url)throw new Error("Video unavailable");
    const body=await request.json().catch(()=>null) as {audioOff?:boolean;videoOff?:boolean;resume?:boolean}|null;
    const token=await dailyRequest<{token:string}>("/meeting-tokens",{method:"POST",timeoutMs:15000,body:{properties:{
      room_name:name,user_id:access.userId,user_name:access.displayName,is_owner:false,
      exp,eject_at_token_exp:true,enable_recording:false,start_cloud_recording:false,auto_start_transcription:false,
      enable_recording_ui:false,enable_live_captions_ui:false,enable_screenshare:access.role==="host",
      enable_prejoin_ui:false,start_audio_off:body?.resume?body.audioOff!==false:true,start_video_off:body?.resume?body.videoOff!==false:false,
      permissions:{canAdmin:false,canSend:access.role==="host"?["video","audio","screenVideo","screenAudio"]:["video","audio"]},
    }}});
    // Recheck after external calls. An end/reissue during provisioning must not deliver a token.
    const current=await authorizeTrial(sessionId);
    if(!current || current.trial.generation!==trial.generation)return reply({error:"Trial access ended"},403);
    const {error}=await trialDb().from("class_sessions").update({daily_room_name:name,daily_room_url:room.url,daily_room_expires_at:trial.expires_at,
      recording_enabled:false,transcription_enabled:false}).eq("id",sessionId).eq("trial_environment",requireTrialEnvironment()).eq("status","active");
    if(error)throw error;
    return reply({token:token.token,roomName:name,roomUrl:room.url,exp,role:access.role==="host"?"teacher":"student",
      customMedia:{teacherId:trial.host_id,recording:false,transcribing:false}});
  }catch{return reply({error:"Video is temporarily unavailable. Please retry.",code:"daily_api_error"},503);}
  finally {
    try {
      await trialDb().rpc("claim_trial_media",{p_environment:requireTrialEnvironment(),p_session:sessionId,p_generation:trial.generation,p_release:true});
      const latest=await getTrial(sessionId);
      if(latest?.media_cleanup_pending)await cleanupTrialMedia(latest);
    }catch{/* Durable cleanup flag and 90-second crash lease remain for the maintenance retry. */}
  }
}
