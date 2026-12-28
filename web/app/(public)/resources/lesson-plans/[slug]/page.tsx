import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { getPublicLessonPlan, getPublicLessonPlans, LESSON_PLAN_HUB } from "@/lib/lesson-plans/public-lesson-plans";
import { findTeacherCompanion } from "@/lib/lesson-plans/teacher-companions";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return getPublicLessonPlans().map(plan => ({ slug: plan.slug }));
}
export async function generateMetadata({ params }: Props) {
  const plan = getPublicLessonPlan((await params).slug);
  return plan ? buildPublicMetadata({
    title: plan.title + " ESL Lesson Plans (" + plan.cefr + "): 3 Online Lessons",
    description: plan.description,
    pathname: plan.pathname,
  }) : { robots: { index: false, follow: false } };
}

export default async function LessonPlanPage({ params }: Props) {
  const plan = getPublicLessonPlan((await params).slug);
  if (!plan) notFound();
  const companion = findTeacherCompanion(plan.companion);
  const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Resources", path: "/resources" }, { name: "Lesson plans", path: LESSON_PLAN_HUB }, { name: plan.title, path: plan.pathname }];
  return <MarketingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(breadcrumbs)).replace(/</g, "\\u003c") }} />
    <header className="rounded-3xl border border-teal-200 bg-teal-50 p-6">
      <p className="text-sm font-bold uppercase tracking-wide text-teal-800">{plan.cefr} · {plan.gradeBand} · 3 × 50 minutes</p>
      <h1>{plan.title}: {plan.cefr} ESL lesson plans for kids</h1>
      <p>{plan.description}</p>
      <p><strong>Final learning product:</strong> {plan.finalProduct}.</p>
      <Link href={plan.downloadHref} className="inline-flex rounded-xl bg-teal-800 px-4 py-3 font-bold !text-white !no-underline">Unlock the free editable Word file</Link>
      <p className="!text-sm">No account or payment needed. Enter your email in our existing resource library, then choose {plan.title} under {plan.packTitle}.</p>
    </header>
    <section aria-label="Three-lesson sequence" className="mt-8">
      <h2>What students will learn</h2>
      {plan.lessons.map((lesson, i) => <article key={lesson.title} className="mb-4 rounded-xl border border-slate-200 p-5">
        <h3 className="!mt-0">Lesson {i+1}: {lesson.title}</h3>
        <p><strong>Learning goal:</strong> {lesson.goal}.</p>
        <p><strong>Check for understanding:</strong> {lesson.evidence}.</p>
      </article>)}
    </section>
    <aside className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
      <h2 className="!mt-0">Try this teaching idea</h2>
      <p>{plan.example}</p>
    </aside>
    <h2>What is included in the free Word plan?</h2>
    <ul><li>Three connected 50-minute lesson sequences with preparation and teaching steps.</li><li>Target-language guidance, independent practice, exit checks and final assessment.</li><li>Final-task choices, rubric, feedback, revision and learner self-assessment.</li></ul>
    {companion && <aside className="rounded-xl border border-slate-200 p-5">
      <h2 className="!mt-0">Pair with a shorter classroom pack</h2>
      <p>For an extra speaking activity, worksheet or slide deck, try <Link href={"/resources/" + companion.slug}>{companion.title}</Link>. Practice online with <Link href={companion.practiceHref}>{companion.practiceLabel}</Link>.</p>
    </aside>}
    <p>For a classroom delivery example, see <Link href="/teach-english-online">how to teach a small-group online English lesson</Link>.</p>
    <p><Link href={plan.downloadHref}>Get the editable mini-series</Link> or <Link href={LESSON_PLAN_HUB}>explore all twelve lesson plans</Link>.</p>
    <aside className="rounded-2xl border border-teal-200 bg-teal-50 p-5">
      <h2 className="!mt-0">Bring your lesson into an online classroom</h2>
      <p>Prepare an activity, teach with your students and assign follow-up practice. <Link href="/english-teaching-platform">See how the platform works</Link> or <Link href="/teacher/signup">start with free Teacher Beta</Link>.</p>
    </aside>
  </MarketingPageShell>;
}
