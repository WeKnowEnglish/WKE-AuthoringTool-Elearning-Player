import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ClassroomGamesArticle } from "@/components/marketing/ClassroomGamesArticle";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const dynamic = "force-static";
export const metadata = {
  ...buildPublicMetadata({ title: "Warm-up Activities for Any Classroom", description: "Eight short classroom warm-ups with steps, examples, online and offline adaptations, language support and learning checks. Includes matching teaching packs.", pathname: "/articles/warm-up-activities-for-any-classroom" }),
  robots: { index: false, follow: false },
};

export default function WarmupsPage() {
  const markdown = readFileSync(join(process.cwd(), "content/teacher-guides/warm-up-activities-for-any-classroom.md"), "utf8");
  return <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: "Articles", path: "/articles" }, { name: "Warm-up activities", path: "/articles/warm-up-activities-for-any-classroom" }]}>
    <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><strong>Preview review copy.</strong> Review the activity instructions and linked resource packs together before publication.</p>
    <ClassroomGamesArticle markdown={markdown} edition="warmups" />
  </MarketingPageShell>;
}
