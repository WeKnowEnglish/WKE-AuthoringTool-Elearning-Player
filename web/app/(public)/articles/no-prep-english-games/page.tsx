import Link from "next/link";
import { SEASONAL_HUB_PATH } from "@/lib/lesson-plans/seasonal-printables";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ClassroomGamesArticle } from "@/components/marketing/ClassroomGamesArticle";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { mediaUrl } from "@/lib/media/public-media-url";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const dynamic = "force-static";
// Production-ready metadata; preview is excluded by the proxy X-Robots-Tag.
export const metadata = {
  ...buildPublicMetadata({ title: "11 No-Prep & Low-Prep English Games for Kids (ESL)", description: "Try 11 no-prep and low-prep English games for kids, with instructions, speaking examples and quick learning checks for online and in-person ESL classes.", openGraphImage: mediaUrl("/articles/no-prep-games/classroom-categories-v1.webp"), pathname: "/articles/no-prep-english-games" }),
};

export default function NoPrepEnglishGamesPage() {
  const article = readFileSync(join(process.cwd(), "content/teacher-guides/no-prep-english-games.md"), "utf8");
  return <MarketingPageShell breadcrumbs={[{name:"Home",path:"/"},{name:"Articles",path:"/articles"},{name:"No-prep English games",path:"/articles/no-prep-english-games"}]}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: "11 no-prep and low-prep English games for kids (ESL)", author: { "@type": "Person", name: "Brady Myers", url: `${SITE_URL}/about` }, publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, mainEntityOfPage: `${SITE_URL}/articles/no-prep-english-games`, dateModified: "2026-12-28", image: mediaUrl("/articles/no-prep-games/classroom-categories-v1.webp") }).replace(/</g, "\\u003c") }} />
    <ClassroomGamesArticle markdown={article} />
    <aside className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-6">
      <h2 className="!mt-0">Need a quiet follow-up?</h2>
      <p>After a class game, switch to a printable word search, picture match or reflection task. Pick a page for KS1 or KS2.</p>
      <Link href={SEASONAL_HUB_PATH} className="inline-flex min-h-11 items-center font-bold">Browse the winter printables</Link>
      <p>For an evergreen follow-up, choose a <Link href="/resources/lesson-plans">free three-lesson ESL plan</Link> or learn to <Link href="/articles/create-esl-vocabulary-activities">turn a word list into independent practice</Link>.</p>
    </aside>
  </MarketingPageShell>;
}
