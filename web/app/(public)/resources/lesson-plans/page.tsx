import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { getPublicLessonPlans, LESSON_PLAN_HUB } from "@/lib/lesson-plans/public-lesson-plans";

export const metadata = buildPublicMetadata({
  title: "Free ESL Lesson Plans for Kids: 36 A1–A2 Lessons",
  description: "Explore 36 A1–A2 ESL lessons for grades 3–7, with goals, learning checks and final tasks. Download 12 editable Word mini-series free after email unlock.",
  pathname: LESSON_PLAN_HUB,
});
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Resources", path: "/resources" }, { name: "Lesson plans", path: LESSON_PLAN_HUB }];

export default function LessonPlanHubPage() {
  const plans = getPublicLessonPlans();
  return <MarketingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(breadcrumbs)).replace(/</g, "\\u003c") }} />
    <header className="rounded-3xl border border-teal-200 bg-teal-50 p-6">
      <h1>Free ESL lesson plans for kids: 36 A1–A2 lessons</h1>
      <p>Plan three connected online lessons rather than searching for three unrelated activities. Each mini-series has three 50-minute lessons with a learning goal, a quick check and a final oral or written product.</p>
      <p className="text-sm font-bold">12 editable Word mini-series · 36 lessons · Grades 3–7 · Free after email unlock, no account required.</p>
    </header>
    <nav aria-label="Choose a lesson-plan topic" className="mt-8">
      {(["A1", "A2"] as const).map(level => <section key={level}>
        <h2>{level} English lesson plans</h2>
        <ul className="grid gap-4 !list-none !pl-0 sm:grid-cols-2">
          {plans.filter(plan => plan.cefr === level).map(plan => <li key={plan.slug} className="rounded-xl border border-slate-200 p-4">
            <Link href={plan.pathname} className="font-extrabold">{plan.title}</Link>
            <p className="text-sm">{plan.description}</p>
            <p className="text-sm font-semibold">{plan.gradeBand} · 3 × 50 minutes</p>
          </li>)}
        </ul>
      </section>)}
    </nav>
    <aside className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
      <h2 className="!mt-0">Need a single, shorter classroom activity instead?</h2>
      <p>Our classroom companion packs contain slides, worksheets, vocabulary and speaking activities. They complement these longer lesson sequences.</p>
      <Link href="/resources">Browse teaching materials and unlock the free Word files</Link>
    </aside>
    <p>Planning your next small-group class? Follow the <Link href="/teach-english-online">45-minute online ESL lesson example</Link> or prepare vocabulary practice with the <Link href="/articles/create-esl-vocabulary-activities">word-list activity guide</Link>.</p>
    <p>Ready to teach online? <Link href="/teacher/signup">Explore free Teacher Beta</Link> or <Link href="/english-teaching-platform">see the teaching platform</Link>.</p>
  </MarketingPageShell>;
}
