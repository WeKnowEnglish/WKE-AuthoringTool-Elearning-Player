import Link from "next/link";
import { MarketingPageShell } from "./MarketingPageShell";
import { LessonPlanDownloadGate } from "./LessonPlanDownloadGate";
import { DailyRoutinesSample, PublicLessonSample } from "@/components/landing/DailyRoutinesSample";
import { TEACHER_COMPANIONS, type TeacherCompanion } from "@/lib/lesson-plans/teacher-companions";

export function TeacherCompanionPage({ pack }: { pack: TeacherCompanion }) {
  const pathname = `/resources/${pack.slug}`;
  const hasPublicQuiz = pack.slug === "daily-routines";

  return (
    <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: "Resources", path: "/resources" }, { name: pack.title, path: pathname }]}>
      <header className="rounded-3xl border border-teal-200 bg-teal-50 p-6 sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">{pack.cefr ?? "A1"} English lesson for primary learners</p>
        <h1 className="mt-3">{pack.seoTitle}</h1>
        <p>{pack.description} Teach one short lesson with the slides and printables, or try the speaking task on its own.</p>
        <a href="#teacher-lesson-plans" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-teal-800 px-4 py-3 text-sm font-extrabold !text-white !no-underline">Get the slides and printables</a>
      </header>

      <section aria-labelledby="teach-in-class">
        <h2 id="teach-in-class">Try this in class</h2>
        <p><strong>Learning goal:</strong> {pack.skillTarget}</p>
        <p><strong>Target language:</strong> {pack.words}.</p>
        <p><strong>Model:</strong> {pack.model}</p>
        <p>{pack.inClass}</p>
      </section>

      {hasPublicQuiz && <div className="not-prose my-8"><DailyRoutinesSample lessonHref="#teacher-lesson-plans" /></div>}
      {pack.sample && <div className="not-prose my-8"><PublicLessonSample quiz={pack.sample} /></div>}

      <h2>What is in the teaching pack?</h2>
      <ul>
        <li>Editable PowerPoint with picture prompts, model language, pair practice and teacher notes.</li>
        <li>{pack.materialsLabel}. Use Word to edit or PDF to print.</li>
        <li>A suggested lesson sequence and a short exit check.</li>
      </ul>

      <LessonPlanDownloadGate sourcePage={pathname} catalog="companions" companionSlug={pack.slug} />
      {pack.alignment && <p><strong>Teach next:</strong> <Link href={pack.alignment.href}>{pack.alignment.title}</Link> in the longer lesson-plan mini-series.</p>}

      {!hasPublicQuiz && !pack.sample && <aside className="mt-8 rounded-2xl border border-teal-200 bg-teal-50 p-6">
        <h2 className="!mt-0">Continue with digital practice</h2>
        <p>{pack.note}</p>
        <Link href={pack.practiceHref} className="inline-flex min-h-11 items-center font-extrabold">{pack.practiceLabel}</Link>
        <p className="!text-sm">Teacher sign-in is required to assign practice. <Link href="/teacher/signup">Create a Teacher Beta account</Link>.</p>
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
