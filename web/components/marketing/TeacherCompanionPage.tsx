import Link from "next/link";
import { MarketingPageShell } from "./MarketingPageShell";
import { LessonPlanDownloadGate } from "./LessonPlanDownloadGate";
import type { TeacherCompanion } from "@/lib/lesson-plans/teacher-companions";

export function TeacherCompanionPage({ pack }: { pack: TeacherCompanion }) {
  const pathname = `/resources/${pack.slug}`;
  return <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: "Resources", path: "/resources" }, { name: pack.title, path: pathname }]}>
    <header className="rounded-3xl border border-teal-200 bg-teal-50 p-6 sm:p-8">
      <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">A1 · Young learners · Editable review pack</p>
      <h1 className="mt-3">{pack.title} resource pack</h1>
      <p>{pack.description} Start with a flexible 25-minute lesson or use one card activity as a short warm-up.</p>
      <a href="#teacher-lesson-plans" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 py-3 text-sm font-extrabold !text-white !no-underline">Get the Word and PDF files ↓</a>
    </header>
    <h2>What is inside?</h2>
    <ul><li>A teacher guide with objectives, timings, support and an exit check.</li><li>Eight picture cards using our existing library illustrations.</li><li>An eight-picture matching worksheet and answer key.</li><li>A supported speaking and writing task: {pack.task.toLowerCase()}.</li><li>Links to matching online vocabulary practice.</li></ul>
    <p><strong>Target words:</strong> {pack.words}.</p>
    <LessonPlanDownloadGate sourcePage={pathname} catalog="companions" companionSlug={pack.slug} />
    <aside className="mt-8 rounded-2xl border border-teal-200 bg-teal-50 p-6">
      <h2 className="!mt-0">Continue with digital practice</h2>
      <p>{pack.note}</p>
      <Link href={`/teacher/activity-builder/library/${pack.activityId}`} className="inline-flex min-h-11 items-center font-extrabold">Preview the matching picture activity →</Link>
      <p className="!text-sm">Teacher sign-in is required to assign practice. New here? <Link href="/teacher/signup">Create a teacher Beta account</Link>.</p>
    </aside>
    <div className="mt-8"><Link href="/articles/warm-up-activities-for-any-classroom">Read eight warm-up activities →</Link><p className="!text-sm"><Link href="/resources">Browse all resources</Link></p></div>
  </MarketingPageShell>;
}
