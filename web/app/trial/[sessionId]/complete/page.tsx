import { notFound } from "next/navigation";
import { TrialComplete } from "@/components/trial-classroom/TrialJourney";
import { trialEnabled } from "@/lib/trial-classroom/server";
import { trialId } from "@/lib/trial-classroom/policy";
export const dynamic="force-dynamic";
export const metadata={title:"Continue learning",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function CompletePage({params}:{params:Promise<{sessionId:string}>}){
  const {sessionId}=await params;
  if(!trialEnabled()||!trialId.safeParse(sessionId).success)notFound();
  return <TrialComplete sessionId={sessionId}/>;
}
