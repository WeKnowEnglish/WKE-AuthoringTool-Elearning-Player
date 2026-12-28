import Link from "next/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { ResourceMarkdown } from "@/components/resources/ResourceMarkdown";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

const pathname = "/articles/create-esl-vocabulary-activities";
const title = "How to Create ESL Vocabulary Activities from One Word List";
const description = "Turn six ESL vocabulary words into study cards, meaning questions, spelling practice and a speaking task. Try a worked example and the WKE teacher workflow.";
export const metadata = buildPublicMetadata({ title, description, pathname });
export const dynamic = "force-static";
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Articles", path: "/articles" }, { name: "Create vocabulary activities", path: pathname }];

export default function CreateVocabularyActivitiesGuide() {
  const article = readFileSync(join(process.cwd(), "content/teacher-guides/create-esl-vocabulary-activities.md"), "utf8");
  const data = [
    buildBreadcrumbJsonLd(breadcrumbs),
    { "@context": "https://schema.org", "@type": "Article", headline: title, description, author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, mainEntityOfPage: SITE_URL + pathname, inLanguage: "en" },
  ];
  return <MarketingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <p className="text-sm font-bold uppercase tracking-wide text-teal-800">WeKnow English teaching guide · Worked example</p>
    <ResourceMarkdown markdown={article} />
    <aside className="rounded-xl border border-teal-200 bg-teal-50 p-5">
      <h2 className="!mt-0">Choose the next step for your class</h2>
      <p>Pick one vocabulary goal, try the public activities, or create your own practice when you are ready.</p>
      <Link href="/resources/lesson-plans">Browse free lesson plans</Link> · <Link href="/teacher/signup">Start free Teacher Beta</Link>
    </aside>
  </MarketingPageShell>;
}
