import { notFound } from "next/navigation";
import { TrialJourney } from "@/components/trial-classroom/TrialJourney";
import { trialEnabled } from "@/lib/trial-classroom/server";
import { trialId } from "@/lib/trial-classroom/policy";
export const dynamic="force-dynamic";
export const metadata={title:"Private family trial",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function TrialPage({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  if(!trialEnabled()||!trialId.safeParse(sessionId).success)notFound();
  return <TrialJourney sessionId={sessionId}/>;
}
