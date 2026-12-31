import { requireTrialEnvironment, trustedTrialEnvironment, type TrialEnvironment } from "./environment";
import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { trialHostEntitled } from "./policy";
import { dailyRequest } from "@/lib/daily/client";
import { opaqueDailyRoomName } from "@/lib/daily/room-name";
import { DailyApiError } from "@/lib/daily/types";

export function trialDb() {
  const db = createServiceRoleSupabase();
  if (!db) throw new Error("Trial service unavailable");
  return db;
}
export function trialEnabled() { return !!trustedTrialEnvironment() && process.env.NATIVE_TRIAL_ENABLED === "true" && !!process.env.NATIVE_TRIAL_HOST_ID && (process.env.NATIVE_TRIAL_INVITE_SECRET?.length ?? 0)>=32; }
export const hashTrialSecret = (value: string) => createHash("sha256").update(requireTrialEnvironment()+":"+value).digest("hex");
export const newTrialSecret = () => randomBytes(32).toString("base64url");
/** Stable Copy invitation; only an explicit seat reissue advances its generation. */
export function trialInvitation(sessionId:string,generation:number) {
  if(!trialEnabled())throw new Error("Trial service unavailable");
  return createHmac("sha256",process.env.NATIVE_TRIAL_INVITE_SECRET!).update(`wke-native-trial:${requireTrialEnvironment()}:${sessionId}:${generation}`).digest("base64url");
}
export const trialCookie = (session: string) => `${process.env.NODE_ENV==="production"?"__Host-":""}wke_trial_${session}`;
export type TrialRow = { session_id: string; environment:TrialEnvironment; host_id: string; state: "waiting" | "live" | "ended" | "expired";
  expires_at: string; generation: number; qa: boolean; media_cleanup_pending: boolean; cleanup_generation: number | null;
  media_inflight:number;media_busy_until:string|null;host_last_seen_at:string };

export async function requireTrialHost() {
  if(!trialEnabled())throw new Error("Trial host access required");
  const auth = await createClient();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !trialHostEntitled(user, { enabled: process.env.NATIVE_TRIAL_ENABLED, hostId: process.env.NATIVE_TRIAL_HOST_ID }, isAdmin(user)))
    throw new Error("Trial host access required");
  return { userId: user!.id, displayName: "Teacher" };
}

async function activeTrialOwner(hostId: string) {
  if (!trialEnabled() || hostId !== process.env.NATIVE_TRIAL_HOST_ID) return false;
  const { data, error } = await trialDb().auth.admin.getUserById(hostId);
  return !error && trialHostEntitled(data.user, { enabled: process.env.NATIVE_TRIAL_ENABLED, hostId: process.env.NATIVE_TRIAL_HOST_ID }, isAdmin(data.user));
}

export async function getTrial(sessionId: string): Promise<TrialRow | null> {
  if (!trialEnabled()) return null;
  const { data, error } = await trialDb().from("native_trials").select("session_id,environment,host_id,state,expires_at,generation,qa,media_cleanup_pending,cleanup_generation,media_inflight,media_busy_until,host_last_seen_at").eq("session_id", sessionId).eq("environment",requireTrialEnvironment()).maybeSingle();
  if (error) throw new Error("Trial service unavailable");
  return data?.environment===requireTrialEnvironment()?data as TrialRow:null;
}

/** Rechecked on every room endpoint. The lease has no Auth-user identity. */
export async function authorizeTrial(sessionId: string, allowEnded = false) {
  const trial = await getTrial(sessionId);
  if (!trial || !(await activeTrialOwner(trial.host_id))) return null;
  const active = ["waiting", "live"].includes(trial.state) && Date.parse(trial.expires_at) > Date.now();
  if (!active && !allowEnded) return null;
  try {
    const host = await requireTrialHost();
    if (host.userId === trial.host_id) return { ...host, role: "host" as const, trial };
  } catch { /* A temporary lease is the only alternative to current host Auth. */ }
  const credential = (await cookies()).get(trialCookie(sessionId))?.value;
  if (!credential) return null;
  const { data, error } = await trialDb().from("native_trial_leases").select("id,revoked_at,generation,last_seen_at")
    .eq("session_id", sessionId).eq("environment",requireTrialEnvironment()).eq("credential_hash", hashTrialSecret(credential)).maybeSingle();
  if (error || !data || ((active || !allowEnded) && (data.revoked_at || data.generation !== trial.generation))) return null;
  return { userId: data.id as string, displayName: "Trial family", role: "member" as const, leaseLastSeenAt:data.last_seen_at as string, trial };
}

export async function trialEvent(trial: TrialRow, subject: string, event: "cta" | "media_join" | "verified_parent" | "verified_parent_signup" | "student_link") {
  const { error } = await trialDb().from("native_trial_events").upsert({ session_id: trial.session_id, environment:requireTrialEnvironment(), subject, event, qa: trial.qa }, { onConflict: "session_id,subject,event", ignoreDuplicates: true });
  if (error) throw new Error("Trial event unavailable");
}

/** Failures stay durable and retryable. Room expiry and token ejection are independent backstops. */
export async function cleanupTrialMedia(trial: TrialRow) {
  if (trial.environment!==requireTrialEnvironment())return false;
  if (!trial.media_cleanup_pending) return true;
  if(trial.media_inflight>0 && trial.media_busy_until && Date.parse(trial.media_busy_until)>Date.now())return false;
  try {
    const name = trialMediaRoomName(trial.session_id,trial.cleanup_generation ?? trial.generation);
    const confirmAbsent=async()=>{
      try {await dailyRequest(`/rooms/${encodeURIComponent(name)}`,{timeoutMs:15000});return false;}
      catch(error){return error instanceof DailyApiError && error.status===404;}
    };
    try {
      // Daily requires a future expiry. Eject known identities and delete the room
      // so previously issued tokens cannot re-enter during that five-second bound.
      await dailyRequest(`/rooms/${encodeURIComponent(name)}`, { method: "POST", timeoutMs:15000, body: { properties: { exp: Math.floor(Date.now()/1000)+5, eject_at_room_exp: true } } });
      const {data:leases,error:leaseError}=await trialDb().from("native_trial_leases").select("id").eq("session_id",trial.session_id).eq("environment",requireTrialEnvironment()).eq("generation",trial.cleanup_generation??trial.generation);
      if(leaseError)throw leaseError;
      try {
        await dailyRequest(`/rooms/${encodeURIComponent(name)}/eject`, { method: "POST", timeoutMs:15000, body: { user_ids: [trial.host_id,...(leases??[]).map(row=>row.id)] } });
      }catch(error) {
        if(!(error instanceof DailyApiError && [400,404].includes(error.status)))throw error;
        try {
          const presence=await dailyRequest<{total_count:number}>(`/rooms/${encodeURIComponent(name)}/presence`,{timeoutMs:15000});
          if(presence.total_count!==0)throw error;
        }catch(presenceError){
          if(!(presenceError instanceof DailyApiError && presenceError.status===404 && await confirmAbsent()))throw presenceError;
        }
      }
      await dailyRequest(`/rooms/${encodeURIComponent(name)}`,{method:"DELETE",timeoutMs:15000});
    } catch(error) {
      if (!(error instanceof DailyApiError && error.status===404 && await confirmAbsent())) throw error;
    }
    const { error } = await trialDb().from("native_trials").update({ media_cleanup_pending: false }).eq("session_id", trial.session_id).eq("environment",requireTrialEnvironment()).eq("generation", trial.generation);
    return !error;
  } catch { return false; }
}

export const trialMediaRoomName = (sessionId:string,generation:number) => `wke-trial-${requireTrialEnvironment()}-${opaqueDailyRoomName(`${sessionId}:trial:${requireTrialEnvironment()}:${generation}`).slice("wke-d-".length)}`;

export async function transitionTrial(trial: TrialRow, action: "start" | "end" | "reissue" | "invitation", hash?: string, deferMedia=false) {
  const {createInitialClassroomRuntimeSnapshot}=await import("@/lib/virtual-classroom/server/runtime-snapshot");
  const { data, error } = await trialDb().rpc("transition_native_trial", { p_environment:requireTrialEnvironment(),p_session: trial.session_id, p_host: trial.host_id, p_action: action, p_hash: hash ?? null,
    p_snapshot:action==="reissue"?createInitialClassroomRuntimeSnapshot({sessionId:trial.session_id,actorUserId:trial.host_id}):null });
  if (error || !data) throw new Error("Trial is unavailable or has ended");
  const current = await getTrial(trial.session_id);
  if(current&&deferMedia){
    const {after}=await import("next/server");
    after(async()=>{await cleanupTrialMedia(current);});
    return false;
  }
  return current ? cleanupTrialMedia(current) : false;
}
