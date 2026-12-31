import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { trialId, trialRequest, sameOriginTrialRequest } from "@/lib/trial-classroom/policy";
import { authorizeTrial, getTrial, hashTrialSecret, newTrialSecret, trialCookie, trialDb, trialEnabled, trialEvent, transitionTrial } from "@/lib/trial-classroom/server";
import { getClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { rateLimitAllow } from "@/lib/rate-limit";

type Context = { params: Promise<{ sessionId: string }> };
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });

export async function GET(_request: Request, context: Context) {
  const { sessionId } = await context.params;
  if (!trialEnabled() || !trialId.safeParse(sessionId).success) return reply({ error: "Trial unavailable" }, 404);
  try {
    const access = await authorizeTrial(sessionId, true);
    if (!access) return reply({ error: "Join this trial first" }, 403);
    const trial = access.trial;
    if (Date.parse(trial.expires_at) <= Date.now() || ["ended","expired"].includes(trial.state)) {
      if (["waiting","live"].includes(trial.state)) await transitionTrial(trial, "end",undefined,true);
      return reply({ state: Date.parse(trial.expires_at)<=Date.now() ? "expired" : trial.state }, 410);
    }
    // Revoked/reissued browser must not receive any further room content.
    const lastSeen=access.role==="host"?trial.host_last_seen_at:access.leaseLastSeenAt;
    if(!lastSeen||Date.now()-Date.parse(lastSeen)>10000){
      const seenAt=new Date().toISOString();
      if(access.role==="host")await trialDb().from("native_trials").update({host_last_seen_at:seenAt}).eq("session_id",sessionId).eq("environment",requireTrialEnvironment());
      else await trialDb().from("native_trial_leases").update({last_seen_at:seenAt}).eq("id",access.userId).eq("environment",requireTrialEnvironment()).eq("generation",trial.generation).is("revoked_at",null);
    }
    const { data: leases } = await trialDb().from("native_trial_leases").select("id,last_seen_at").eq("session_id", sessionId).eq("environment",requireTrialEnvironment()).eq("generation",trial.generation).is("revoked_at",null);
    const snapshot = trial.state === "live" || access.role === "host" ? await getClassroomRuntimeSnapshot(sessionId) : null;
    if((trial.state==="live"||access.role==="host")&&!snapshot)return reply({error:"Classroom state is temporarily unavailable. Please retry."},503);
    return reply({ state: trial.state, expiresAt: trial.expires_at, role: access.role, userId: access.userId, snapshot,
      participants: [{ userId: trial.host_id, displayName: "Teacher", role: "teacher", status: access.role==="host"||Date.now()-Date.parse(trial.host_last_seen_at)<30000?"active":"away", handRaised: false },
        ...(leases ?? []).map(lease => ({ userId: lease.id, displayName: "Trial family", role: "student", status:Date.now()-Date.parse(lease.last_seen_at)<30000?"active":"away", handRaised: false }))] });
  } catch { return reply({ error: "Connection interrupted. Please retry." }, 503); }
}

export async function POST(request: Request, context: Context) {
  const { sessionId } = await context.params;
  if (!trialEnabled() || !trialId.safeParse(sessionId).success) return reply({ error: "Trial unavailable" }, 404);
  if (!sameOriginTrialRequest(request)) return reply({ error: "Invalid origin" }, 403);
  if (!(await rateLimitAllow(`trial-admission:${sessionId}`,60,60000))) return reply({error:"Please wait a moment and retry."},429);
  if (Number(request.headers.get("content-length")) > 4096) return reply({ error: "Request too large" }, 413);
  const raw = await request.text();
  if (raw.length > 4096) return reply({ error: "Request too large" }, 413);
  const parsed = trialRequest.safeParse((() => { try { return JSON.parse(raw); } catch { return null; } })());
  if (!parsed.success) return reply({ error: "Enter a valid parent email" }, 400);
  try {
    const body = parsed.data;
    if (body.action === "prepare") {
      if (!(await getTrial(sessionId))) return reply({ error: "Trial unavailable" },404);
      const response = reply({ ok: true });
      const credential=(await cookies()).get(trialCookie(sessionId))?.value;
      let rotate=!credential;
      if(credential){
        const trial=await getTrial(sessionId);
        const {data:oldLease,error}=await trialDb().from("native_trial_leases").select("generation,revoked_at").eq("session_id",sessionId).eq("environment",requireTrialEnvironment()).eq("credential_hash",hashTrialSecret(credential)).maybeSingle();
        if(error)return reply({error:"Please retry joining"},503);
        rotate=!!oldLease&&(!!oldLease.revoked_at||oldLease.generation!==trial?.generation);
      }
      if (rotate) response.cookies.set(trialCookie(sessionId), newTrialSecret(),
        { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 7200 });
      return response;
    }
    if (body.action === "cta") {
      const access = await authorizeTrial(sessionId,true);
      const credential=(await cookies()).get(trialCookie(sessionId))?.value;
      let trial=access?.trial;
      let subject=access?.userId;
      if(!subject&&credential){
        // A reissued family may still continue learning. This permits attribution
        // only and cannot read classroom state or restore the revoked seat.
        trial=(await getTrial(sessionId))??undefined;
        const {data,error}=await trialDb().from("native_trial_leases").select("id").eq("session_id",sessionId).eq("environment",requireTrialEnvironment())
          .eq("credential_hash",hashTrialSecret(credential)).gt("admitted_at",new Date(Date.now()-30*86400000).toISOString()).maybeSingle();
        if(!error&&data)subject=data.id;
      }
      if(!trial||!subject)return reply({error:"Trial unavailable"},403);
      await trialEvent(trial,subject,"cta");
      const response=reply({ok:true});
      if(credential)response.cookies.set(trialCookie(sessionId),credential,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:30*86400});
      return response;
    }
    const credential = (await cookies()).get(trialCookie(sessionId))?.value;
    if (!credential) return reply({ error: "Please retry joining" },409);
    const { data, error } = await trialDb().rpc("admit_native_trial", { p_environment:requireTrialEnvironment(),p_session: sessionId, p_invite: hashTrialSecret(body.invitation),
      p_credential: hashTrialSecret(credential), p_id: randomUUID(), p_email: body.email.toLowerCase() });
    if (error) return reply({ error: "Connection interrupted. Please retry." },503);
    if (!data) return reply({ error: "This invitation has expired, ended, or its family seat is already in use. Ask your teacher for help." },403);
    if (!(await authorizeTrial(sessionId))) return reply({ error: "Trial unavailable" },403);
    return reply({ ok: true });
  } catch { return reply({ error: "Connection interrupted. Please retry." },503); }
}
