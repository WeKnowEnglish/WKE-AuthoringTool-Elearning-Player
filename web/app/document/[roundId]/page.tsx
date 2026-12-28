import { DocumentSessionView } from "@/components/document-activity/DocumentSessionView";
import { LegacyActivityPage } from "@/components/legacy-activity/LegacyActivityPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Saved writing", robots: { index:false,follow:false } };
export default async function HistoricalActivityRoute({params,searchParams}:{params:Promise<{roundId:string}>;searchParams:Promise<{page?:string}>}) {
  const {roundId}=await params;
  const {page}=await searchParams;
  return <LegacyActivityPage kind="document" id={roundId} page={page} legacy={<DocumentSessionView/>}/>;
}
