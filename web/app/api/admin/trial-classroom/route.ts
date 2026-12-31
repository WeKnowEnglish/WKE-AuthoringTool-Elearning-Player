import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTrialHost, trialDb, getTrial, trialInvitation, hashTrialSecret, transitionTrial } from "@/lib/trial-classroom/server";
import { sameOriginTrialRequest, trialId } from "@/lib/trial-classroom/policy";
import { createInitialClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";

const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), requestId: z.uuid(), minutes: z.number().int().min(5).max(120), qa: z.boolean() }).strict(),
  z.object({ action: z.enum(["start","end","invitation","reissue","retry"]), sessionId: trialId }).strict(),
  z.object({ action:z.literal("followup"),sessionId:trialId,leaseId:z.uuid(),status:z.enum(["new","follow_up","contacted","closed"]),note:z.string().trim().max(1000) }).strict(),
]);
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET() {
  try {
    const host = await requireTrialHost();
    const db = trialDb();
    const { data, error } = await db.from("native_trials").select("session_id,state,expires_at,qa,media_cleanup_pending,native_trial_leases(id,parent_email,admitted_at,revoked_at,followup_status,followup_note),native_trial_events(event,subject,created_at)")
      .eq("host_id",host.userId).eq("environment",requireTrialEnvironment()).order("created_at",{ascending:false}).limit(50);
    if (error) return reply({ error: "Trial service unavailable" },503);
    return reply({ trials: data });
  } catch { return reply({ error: "Trial host access required" },403); }
}
export async function POST(request: Request) {
  if (!sameOriginTrialRequest(request)) return reply({ error: "Invalid origin" },403);
  try {
    const host = await requireTrialHost();
    const raw = await request.text();
    if (raw.length>4096) return reply({error:"Request too large"},413);
    const parsed = command.safeParse(JSON.parse(raw));
    if (!parsed.success) return reply({error:"Invalid trial request"},400);
    const body = parsed.data;
    if (body.action === "create") {
      const sessionId = `vcs_trial_${randomUUID().replaceAll("-","")}`;
      const invitation=trialInvitation(sessionId,1);
      const snapshot = createInitialClassroomRuntimeSnapshot({ sessionId, actorUserId: host.userId });
      const { data, error } = await trialDb().rpc("create_native_trial", { p_environment:requireTrialEnvironment(),p_session: sessionId, p_host: host.userId, p_request: body.requestId,
        p_hash: hashTrialSecret(invitation), p_minutes: body.minutes, p_qa: requireTrialEnvironment()!=="production"||body.qa, p_snapshot: snapshot });
      if (error || !data) return reply({error:"Could not create trial. Retry safely."},503);
      // A duplicate request must never return an invitation that was not persisted.
      return reply({ sessionId: data });
    }
    const trial = await getTrial(body.sessionId);
    if (!trial || trial.host_id!==host.userId) return reply({error:"Trial unavailable"},404);
    if(body.action==="followup"){
      const {data,error}=await trialDb().from("native_trial_leases").update({followup_status:body.status,followup_note:body.note||null})
        .eq("id",body.leaseId).eq("session_id",body.sessionId).eq("environment",requireTrialEnvironment()).select("id");
      if(error||!data?.length)return reply({error:"Could not save follow-up"},503);
      return reply({ok:true});
    }
    if(["invitation","reissue"].includes(body.action)&&(!["waiting","live"].includes(trial.state)||Date.parse(trial.expires_at)<=Date.now()))return reply({error:"This trial has ended or expired"},409);
    const invitation=trialInvitation(trial.session_id,trial.generation+(body.action==="reissue"?1:0));
    const { cleanupTrialMedia } = await import("@/lib/trial-classroom/server");
    const mediaClean = body.action==="retry" ? await cleanupTrialMedia(trial) : await transitionTrial(trial,body.action,
      ["invitation","reissue"].includes(body.action) ? hashTrialSecret(invitation) : undefined);
    return reply({ ok:true, mediaCleanupPending:!mediaClean,
      ...(["invitation","reissue"].includes(body.action) ? { invitationPath:`/trial/${body.sessionId}#invite=${invitation}` } : {}) });
  } catch { return reply({error:"Trial host access required or trial service unavailable"},403); }
}
