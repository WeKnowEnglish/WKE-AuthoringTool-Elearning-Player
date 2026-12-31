import Link from "next/link";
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
    <PublicResourceLibrary items={getPublicResourceCatalog()} navigation={<nav aria-label="More teaching resources" className="flex flex-wrap gap-x-5 text-sm font-semibold text-[#205b78]">
      <Link href="/resources/lesson-plans" className="inline-flex min-h-11 items-center hover:underline">All ESL lesson plans</Link>
      <Link href="/resources/winter-printables" className="inline-flex min-h-11 items-center hover:underline">Christmas and winter printables</Link>
      <Link href="/easy-readers/the-new-student" className="inline-flex min-h-11 items-center hover:underline">The New Student</Link>
      <Link href="/easy-readers/where-is-milo" className="inline-flex min-h-11 items-center hover:underline">Where Is Milo?</Link>
      <Link href="/articles" className="inline-flex min-h-11 items-center hover:underline">Teaching articles</Link>
      <Link href="/world-explorer" className="inline-flex min-h-11 items-center hover:underline">World Explorer: interactive globe</Link>
      <Link href="/teacher-training" className="inline-flex min-h-11 items-center hover:underline">Teacher training</Link>
    </nav>}>
      <LessonPlanDownloadGate sourcePage="/resources" catalog="mini-series" />
    </PublicResourceLibrary>
    <SiteFooter />
  </div>;
}
