import { readFileSync } from "node:fs";
import { join } from "node:path";
import ReactMarkdown from "react-markdown";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const dynamic = "force-static";
// The original activities are intentionally unfinished. Do not index this draft
// or add it to the public sitemap until the author has completed and reviewed it.
export const metadata = {
  ...buildPublicMetadata({ title: "No-Prep English Games for Kids: Online and Offline", description: "A teacher's guide to purposeful English games for primary learners, with online and offline adaptations, support ideas, and checks for understanding.", pathname: "/resources/no-prep-english-games" }),
  robots: { index: false, follow: false },
};

export default function NoPrepEnglishGamesPage() {
  const article = readFileSync(join(process.cwd(), "content/teacher-guides/no-prep-english-games.md"), "utf8");
  return <MarketingPageShell breadcrumbs={[{name:"Home",path:"/"},{name:"Resources",path:"/resources"},{name:"No-prep English games",path:"/resources/no-prep-english-games"}]}>
    <aside className="mb-7 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><strong>Editorial preview · original activities to add</strong><p className="mt-2">The guide text is ready for review. Five marked spaces below are reserved for Brady’s own games and classroom examples. This draft is not indexed for search.</p></aside>
    <p className="text-sm font-bold uppercase tracking-wide text-teal-800">Ready for your next English lesson</p>
    <h1>No-prep English games for kids: online and offline</h1>
    <p className="text-sm text-slate-600">Prepared for Brady Myers · WeKnow English · Editorial draft</p>
    <ReactMarkdown components={{ blockquote: ({children}) => <blockquote className="my-5 rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 p-5 text-sm not-italic">{children}</blockquote> }}>{article}</ReactMarkdown>
  </MarketingPageShell>;
}
