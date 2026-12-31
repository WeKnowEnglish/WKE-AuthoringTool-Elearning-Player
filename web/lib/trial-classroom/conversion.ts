import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import "server-only";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getTrial, hashTrialSecret, trialDb, trialEnabled, trialEvent } from "./server";

/** Observation only, after normal parent authentication and verification. Never provisions or links. */
export async function observeTrialConversion(user:User, linkedStudentCount:number) {
  if(!trialEnabled() || !user.email_confirmed_at || !user.email)return;
  const db=trialDb();
  const jar=await cookies();
  for(const cookie of jar.getAll().filter(value=>/^(?:__Host-)?wke_trial_vcs_trial_[a-f0-9]{32}$/.test(value.name)).slice(0,10)) {
    const sessionId=cookie.name.replace(/^__Host-/,"").slice("wke_trial_".length);
    const {data:lease}=await db.from("native_trial_leases").select("id,parent_email,admitted_at")
      .eq("session_id",sessionId).eq("environment",requireTrialEnvironment()).eq("credential_hash",hashTrialSecret(cookie.value)).maybeSingle();
    if(!lease || lease.parent_email?.toLowerCase()!==user.email.toLowerCase())continue;
    const {data:cta}=await db.from("native_trial_events").select("subject").eq("session_id",sessionId).eq("environment",requireTrialEnvironment()).eq("subject",lease.id).eq("event","cta").maybeSingle();
    const trial=await getTrial(sessionId);
    if(!cta || !trial)continue;
    // Current verified Auth owns the email; the supplied trial email alone proves nothing.
    await trialEvent(trial,lease.id,"verified_parent");
    if(Date.parse(user.created_at)>=Date.parse(lease.admitted_at))await trialEvent(trial,lease.id,"verified_parent_signup");
    if(linkedStudentCount>0) {
      // Use the established, RLS-protected guardian RPC again. No service-role guardian access.
      const auth=await createClient();
      const {data,error}=await auth.rpc("parent_linked_students");
      if(!error && Array.isArray(data) && data.length>0)await trialEvent(trial,lease.id,"student_link");
    }
  }
}
