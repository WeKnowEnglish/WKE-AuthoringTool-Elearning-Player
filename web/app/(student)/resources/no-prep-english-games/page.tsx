import { readFileSync } from "node:fs";
import { join } from "node:path";
import ReactMarkdown from "react-markdown";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const dynamic = "force-static";
// Keep this editorial preview out of search until the author reviews the
// expanded instructions and explicitly approves public publication.
export const metadata = {
  ...buildPublicMetadata({ title: "11 No-Prep and Low-Prep English Games for Kids", description: "Eleven classroom games from Brady Myers's teaching collection, with online and offline instructions, language support, and clearly labelled light-prep variations.", pathname: "/resources/no-prep-english-games" }),
  robots: { index: false, follow: false },
};

export default function NoPrepEnglishGamesPage() {
  const article = readFileSync(join(process.cwd(), "content/teacher-guides/no-prep-english-games.md"), "utf8");
  return <MarketingPageShell breadcrumbs={[{name:"Home",path:"/"},{name:"Resources",path:"/resources"},{name:"No-prep English games",path:"/resources/no-prep-english-games"}]}>
    <aside className="mb-7 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><strong>Editorial preview · 11 activities ready to review</strong><p className="mt-2">Expanded from Brady’s classroom notes, with suggested examples and adaptations for review. Taboo and other activities needing setup are labelled. This preview is not indexed for search.</p></aside>
    <p className="text-sm font-bold uppercase tracking-wide text-teal-800">Ready for your next English lesson</p>
    <h1>11 no-prep and low-prep English games for kids</h1>
    <p className="text-sm text-slate-600">From Brady Myers’s classroom collection · WeKnow English · Adapted for online and offline lessons</p>
    <ReactMarkdown components={{ blockquote: ({children}) => <blockquote className="my-5 rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 p-5 text-sm not-italic">{children}</blockquote> }}>{article}</ReactMarkdown>
  </MarketingPageShell>;
}
