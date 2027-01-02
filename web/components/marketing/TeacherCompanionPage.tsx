import Link from "next/link";
import { companionPlayHref } from "@/lib/free-play/path";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import { SCHOOL_THINGS_PRACTICE_PATH } from "@/lib/digital-packs/school-things";
import { WHOLE_DAY_PATH } from "@/lib/digital-packs/day-in-my-life";
import { MORNING_ROUTINES_PATH } from "@/lib/digital-packs/morning-routines";
import { getRelatedLessonPlans } from "@/lib/lesson-plans/public-lesson-plans";
import { MarketingPageShell } from "./MarketingPageShell";
import { LessonPlanDownloadGate } from "./LessonPlanDownloadGate";
import { DailyRoutinesSample, PublicLessonSample } from "@/components/landing/DailyRoutinesSample";
import { DailyRoutinesListening } from "@/components/landing/DailyRoutinesListening";
import { TEACHER_COMPANIONS, type TeacherCompanion } from "@/lib/lesson-plans/teacher-companions";

export function TeacherCompanionPage({ pack }: { pack: TeacherCompanion }) {
  const pathname = `/resources/${pack.slug}`;
  const playHref = companionPlayHref(pack.slug);
  const relatedPlans = getRelatedLessonPlans(pack.slug);
  const hasPublicQuiz = pack.slug === "daily-routines";
  const digital = Object.values(COMMUNICATION_PACKS).find(entry => entry.companionPath === pathname);

  return (
    <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: "Resources", path: "/resources" }, { name: pack.title, path: pathname }]}>
      <header className="rounded-3xl border border-teal-200 bg-teal-50 p-6 sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">{pack.cefr ?? "A1"} English lesson for primary learners</p>
        <h1 className="mt-3">{pack.seoTitle}</h1>
        <p>{pack.description} Teach one short lesson with the slides and printables, or try the speaking task on its own.</p>
        {playHref && <div className="mt-4 flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- isolate the anonymous practice document */}
          <a href={playHref} aria-label={"Play " + pack.title + " online"} className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 bg-white px-4 py-3 text-sm font-extrabold text-teal-900 !no-underline">Play online</a>
          <span className="text-sm font-semibold text-teal-900">No account or email needed to play.</span>
        </div>}
        {hasPublicQuiz && <a href="#daily-routines-listening" className="mr-3 mt-4 inline-flex min-h-11 items-center rounded-lg border border-teal-700 bg-white px-4 py-3 text-sm font-extrabold text-teal-900 !no-underline">Try the listening activity</a>}
        <a href="#teacher-lesson-plans" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 py-3 text-sm font-extrabold !text-white !no-underline">Get the slides and printables</a>
      </header>

      <section aria-labelledby="teach-in-class">
        <h2 id="teach-in-class">Try this in class</h2>
        <p><strong>Learning goal:</strong> {pack.skillTarget}</p>
        <p><strong>Target language:</strong> {pack.words}.</p>
        <p><strong>Model:</strong> {pack.model}</p>
        <p>{pack.inClass}</p>
      </section>

      {hasPublicQuiz && <aside className="my-6 rounded-2xl border border-violet-200 bg-violet-50 p-5">
        <h2 className="!mt-0">Ready for the Day! Morning Routines digital pack</h2>
        <p>Work through three A1 lessons with 12 activities: action words, listening and clock times, then a personal routine and revision.</p>
        <div className="flex flex-wrap gap-x-5">
          <Link className="inline-flex min-h-11 items-center font-bold" href={MORNING_ROUTINES_PATH}>Open the complete Morning Routines pack</Link>
          <Link className="inline-flex min-h-11 items-center font-bold" href={WHOLE_DAY_PATH}>Next pack: A Day in My Life</Link>
        </div>
      </aside>}
      {pack.slug === "school-things" && <aside className="my-6 rounded-2xl border border-violet-200 bg-violet-50 p-5">
        <h2 className="!mt-0">School Things: Borrow and Return</h2>
        <p>Practise eight classroom objects, listen to short borrowing conversations, and try a partner role-play.</p>
        <Link className="inline-flex min-h-11 items-center font-bold" href={SCHOOL_THINGS_PRACTICE_PATH}>Try the School Things digital pack (no account needed)</Link>
      </aside>}
      {digital && <aside className="my-6 rounded-2xl border border-violet-200 bg-violet-50 p-5">
        <h2 className="!mt-0">{digital.name} digital pack</h2>
        <p>{digital.summary}</p>
        <Link className="inline-flex min-h-11 items-center font-bold" href={digital.practicePath}>Try the {digital.name} digital pack (no account needed)</Link>
      </aside>}
      {hasPublicQuiz && <div className="not-prose my-8"><DailyRoutinesSample lessonHref="#teacher-lesson-plans" /></div>}
      {hasPublicQuiz && <div className="not-prose my-8"><DailyRoutinesListening /></div>}
      {pack.sample && <div className="not-prose my-8"><PublicLessonSample quiz={pack.sample} /></div>}

      <h2>What is in the teaching pack?</h2>
      <ul>
        <li>Editable PowerPoint with picture prompts, model language, pair practice and teacher notes.</li>
        <li>{pack.materialsLabel}. Use Word to edit or PDF to print.</li>
        <li>A suggested lesson sequence and a short exit check.</li>
      </ul>

      <LessonPlanDownloadGate sourcePage={pathname} catalog="companions" companionSlug={pack.slug} />
      {relatedPlans.length > 0 && <aside className="mt-6 rounded-xl border border-slate-200 p-5">
        <h2 className="!mt-0">Build a longer course from this topic</h2>
        <p>Use this shorter pack alongside a three-lesson sequence with goals, learning checks and a final task.</p>
        <ul>{relatedPlans.map(plan => <li key={plan.slug}><Link href={plan.pathname}>{plan.title}: {plan.cefr} ESL lesson plans</Link></li>)}</ul>
      </aside>}
      {pack.alignment && <p><strong>Teach next:</strong> <Link href={pack.alignment.href}>{pack.alignment.title}</Link> in the longer lesson-plan mini-series.</p>}

      {!hasPublicQuiz && !pack.sample && <aside className="mt-8 rounded-2xl border border-teal-200 bg-teal-50 p-6">
        <h2 className="!mt-0">Continue with digital practice</h2>
        <p>{pack.note}</p>
        <Link href={pack.practiceHref} className="inline-flex min-h-11 items-center font-extrabold">{pack.practiceLabel}</Link>
        <p className="!text-sm">Try the digital practice first. When you are ready to assign it, create a free Teacher Beta account from the activity.</p>
      </aside>}

      <nav aria-label="More classroom resources" className="mt-8">
        <h2>More lessons and classroom games</h2>
        <ul>
          {TEACHER_COMPANIONS.filter(other => other.slug !== pack.slug).map(other => (
            <li key={other.slug}><Link href={`/resources/${other.slug}`}>{other.title} ESL lesson</Link></li>
          ))}
          <li><Link href="/articles/no-prep-english-games">No-prep and low-prep ESL games for kids</Link></li>
        </ul>
      </nav>
    </MarketingPageShell>
  );
}
