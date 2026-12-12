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
  ...buildPublicMetadata({ title: "11 No-Prep and Low-Prep ESL Games for Kids", description: "Find 11 no-prep and low-prep ESL games for kids, including quick vocabulary review and speaking games for online or in-person English lessons.", openGraphImage: mediaUrl("/articles/no-prep-games/classroom-categories-v1.webp"), pathname: "/articles/no-prep-english-games" }),
};

export default function NoPrepEnglishGamesPage() {
  const article = readFileSync(join(process.cwd(), "content/teacher-guides/no-prep-english-games.md"), "utf8");
  return <MarketingPageShell breadcrumbs={[{name:"Home",path:"/"},{name:"Articles",path:"/articles"},{name:"No-prep English games",path:"/articles/no-prep-english-games"}]}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: "11 no-prep and low-prep ESL games for kids", author: { "@type": "Person", name: "Brady Myers", url: `${SITE_URL}/about` }, publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, mainEntityOfPage: `${SITE_URL}/articles/no-prep-english-games`, dateModified: "2026-12-12", image: mediaUrl("/articles/no-prep-games/classroom-categories-v1.webp") }).replace(/</g, "\\u003c") }} />
    <ClassroomGamesArticle markdown={article} />
  </MarketingPageShell>;
}
