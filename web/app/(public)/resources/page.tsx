import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { LessonPlanDownloadGate } from "@/components/marketing/LessonPlanDownloadGate";
import { PublicResourceLibrary } from "@/components/marketing/PublicResourceLibrary";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { getPublicResourceCatalog } from "@/lib/lesson-plans/public-resource-catalog";

export const metadata = buildPublicMetadata({
  title: "Free English Teaching Resources and Lesson Plans",
  description: "Browse free ESL resources for online and in-person tutors. Find printable worksheets, editable teaching materials, A1–A2 lesson plans, easy readers and classroom activities.",
  pathname: "/resources",
});

export default function ResourcesPage() {
  return <div className="min-h-dvh bg-[#f7f5f0] pb-14 text-[#17354a]">
    <MarketingHeader />
    <PublicResourceLibrary items={getPublicResourceCatalog()}>
      <LessonPlanDownloadGate sourcePage="/resources" catalog="mini-series" />
    </PublicResourceLibrary>
    <SiteFooter />
  </div>;
}
