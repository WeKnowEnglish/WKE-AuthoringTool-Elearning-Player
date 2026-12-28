import { WordCardsSessionView } from "@/components/word-cards/WordCardsSessionView";
import { LegacyActivityPage } from "@/components/legacy-activity/LegacyActivityPage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Saved word cards", robots: { index:false,follow:false } };
export default async function HistoricalActivityRoute({params,searchParams}:{params:Promise<{joinCode:string}>;searchParams:Promise<{page?:string}>}) {
  const {joinCode}=await params;
  const {page}=await searchParams;
  return <LegacyActivityPage kind="word_cards" id={joinCode} page={page} legacy={<WordCardsSessionView/>}/>;
}
