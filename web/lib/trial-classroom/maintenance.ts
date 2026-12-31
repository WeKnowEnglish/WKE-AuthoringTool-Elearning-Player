import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import "server-only";
import { cleanupTrialMedia, getTrial, transitionTrial, trialDb, trialEnabled } from "./server";

export async function maintainNativeTrials() {
  if(!trialEnabled())return;
  const db=trialDb();
  const {data,error}=await db.from("native_trials").select("session_id").eq("environment",requireTrialEnvironment())
    .or(`media_cleanup_pending.eq.true,and(state.in.(waiting,live),expires_at.lt.${new Date().toISOString()})`).limit(100);
  if(error)throw new Error("Trial maintenance unavailable");
  for(const row of data ?? []) {
    const trial=await getTrial(row.session_id);
    if(!trial)continue;
    if(["waiting","live"].includes(trial.state)&&Date.parse(trial.expires_at)<=Date.now())await transitionTrial(trial,"end");
    else await cleanupTrialMedia(trial);
  }
  const {error:cleanupError}=await db.rpc("cleanup_native_trials",{p_environment:requireTrialEnvironment()});
  if(cleanupError)throw new Error("Trial retention cleanup unavailable");
}
