import { WhiteboardPilotSession } from "@/components/pilots/whiteboard/WhiteboardPilotSession";
import { LegacyActivityPage } from "@/components/legacy-activity/LegacyActivityPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Saved whiteboard", robots: { index:false,follow:false } };
export default async function HistoricalActivityRoute({params,searchParams}:{params:Promise<{sessionId:string}>;searchParams:Promise<{page?:string}>}) {
  const {sessionId}=await params;
  const {page}=await searchParams;
  return <LegacyActivityPage kind="whiteboard" id={sessionId} page={page} legacy={<WhiteboardPilotSession/>}/>;
}
