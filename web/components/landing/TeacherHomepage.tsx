import { ArrowDown, BookOpen, Pencil, Video, ClipboardCheck, Users, CalendarCheck } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { LANGUAGE_LEARNING_STATISTICS } from "@/lib/marketing/language-learning-statistics";
import { DailyRoutinesSample } from "./DailyRoutinesSample";
import { TrackedMarketingLink } from "./HomepageAnalytics";

import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_PATH } from "@/lib/marketing/teacher-platform";

const featureIcons = { library: BookOpen, create: Pencil, live: Video, homework: ClipboardCheck, classes: Users, attendance: CalendarCheck };
const featureLabels = {
  library: ["Teaching library", "Ready-made materials"],
  create: ["Activity creation", "Make it your own"],
  live: ["Live teaching", "Up to 3 students in Beta"],
  homework: ["Homework", "Assign and review"],
  classes: ["Class management", "Students and results"],
  attendance: ["Attendance", "Main virtual classroom"],
};
const shell = "mx-auto max-w-6xl px-4 sm:px-8";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-4";
const resources = [
  {
    href: "/resources/daily-routines",
    title: "Daily Routines ESL lesson plans",
    summary: "Editable A1 Word plans for morning routines and everyday actions. Free with an email address.",
  },
  {
    href: "/articles/no-prep-english-games",
    title: "No-prep and low-prep English games",
    summary: "11 games for kids, with instructions for online and in-person classes.",
  },
  {
    href: "/teach-english-online",
    title: "How to teach English online to kids",
    summary: "Practical ways to structure a lesson, get learners talking, and check understanding.",
  },
] as const;

const steps = [
  ["Prepare", "Choose or create an activity.", "prepare"],
  ["Teach", "Bring the language to life.", "teach"],
  ["Assign", "Keep practice going at home.", "practise"],
  ["Review", "Choose the next learning step.", "review"],
] as const;

export function TeacherHomepage() {
  return (
    <>
      <section className="bg-[#181434] text-white" aria-labelledby="home-heading">
        <div className={`${shell} grid items-center gap-8 py-9 sm:gap-10 sm:py-14 lg:grid-cols-[1fr_1.06fr] lg:gap-12 lg:py-16`}>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-violet-200">
              For primary English teachers and tutors
            </p>
            <h1 id="home-heading" className="mt-3 max-w-[15ch] text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your English classroom,{" "}<span className="block text-violet-200">connected.</span>
            </h1>
            <p className="mt-4 max-w-[42ch] text-base leading-relaxed text-violet-100 sm:text-lg">
              Ready-made ESL activities, live online teaching, activity creation, homework and class management—all with WeKnow English.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a href="#daily-routines-quiz" className={`${focus} inline-flex min-h-12 items-center gap-2 rounded-xl border border-violet-300 px-5 py-2.5 text-sm font-extrabold text-white outline-white hover:bg-violet-900`}>
                Try the free quiz <ArrowDown size={16} aria-hidden="true" />
              </a>
              <TrackedMarketingLink
                href="/teacher/signup"
                event="teacher_signup_start"
                eventProps={{ cta: "homepage_beta", userRole: "teacher" }}
                className={`${focus} inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-violet-950 outline-white hover:bg-violet-100`}
              >
                Create a free teacher account <span aria-hidden="true">→</span>
              </TrackedMarketingLink>
            </div>
          </div>

          <div id="starter-activities" className="min-w-0 scroll-mt-4">
            <DailyRoutinesSample />
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white" aria-labelledby="workflow-heading">
        <div className={`${shell} py-6 sm:py-9`}>
          <h2 id="workflow-heading" className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            One teaching workflow, from preparation to progress
          </h2>
          <ol className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {steps.map(([title, body, scene]) => (
              <li key={title} className="flex flex-col items-center rounded-2xl border border-violet-100 bg-violet-50/60 p-3 text-center sm:p-4">
                <Image data-homepage-scene src={`/brand/${scene}.webp`} alt="" width={160} height={90} className="h-auto w-full max-w-40 rounded-xl" style={{ height: "auto" }} sizes="160px" />
                <h3 className="mt-2 text-sm font-extrabold text-slate-950 sm:text-base">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{body}</p>
              </li>
            ))}
          </ol>
          <Link href="/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary" className={`${focus} mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-extrabold text-violet-800 outline-violet-700 underline underline-offset-4`}>
            Open the WKE Library <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="border-b border-violet-100 bg-violet-50/60" aria-labelledby="platform-heading">
        <div className={`${shell} py-6 sm:py-9`}>
          <p className="text-xs font-extrabold uppercase tracking-widest text-violet-700">The WeKnow English teaching platform</p>
          <h2 id="platform-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">More of your teaching day, in one place</h2>
          <ul data-homepage-features className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            {TEACHER_PLATFORM_FEATURES.map(feature => {
              const Icon = featureIcons[feature.id];
              const [title, note] = featureLabels[feature.id];
              return <li key={feature.id}>
                <Link href={`${TEACHER_PLATFORM_PATH}#${feature.id}`} className={`${focus} flex h-full min-h-24 flex-col gap-2 rounded-xl border border-violet-200 bg-white p-3 outline-violet-700 hover:border-violet-500 sm:flex-row sm:items-center sm:gap-3 sm:p-4`}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700"><Icon size={19} aria-hidden="true" /></span>
                  <span><span className="block text-sm font-extrabold leading-snug text-slate-950">{title}</span><span className="mt-1 block text-xs leading-snug text-slate-600">{note}</span></span>
                </Link>
              </li>;
            })}
          </ul>
          <Link href={TEACHER_PLATFORM_PATH} className={`${focus} mt-5 inline-flex min-h-11 items-center font-extrabold text-violet-800 outline-violet-700 underline underline-offset-4`}>See the complete English teaching workflow →</Link>
        </div>
      </section>

      <section aria-labelledby="language-learning-heading" data-language-learning-statistics className="border-b border-slate-200 bg-white">
        <div className={`${shell} py-6 sm:py-9`}>
          <p className="text-xs font-extrabold uppercase tracking-widest text-violet-700">A foundation for lifelong language learning</p>
          <h2 id="language-learning-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Language skills reach beyond the classroom</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">Help students build the curiosity and confidence to keep using languages throughout their lives.</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {LANGUAGE_LEARNING_STATISTICS.map(stat => <div key={stat.title} className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
              <dt className="text-sm font-extrabold text-slate-950">{stat.title}</dt>
              <dd className="mt-2 text-4xl font-extrabold tracking-tight text-violet-700">{stat.value}</dd>
              <dd className="mt-2 text-sm leading-relaxed text-slate-700">{stat.description}</dd>
              <dd className="mt-3 text-xs leading-relaxed text-slate-600">{stat.population}<br /><a href={stat.href} className={`${focus} inline-flex min-h-11 items-center font-semibold text-violet-800 outline-violet-700 underline underline-offset-4`}>{stat.source} ↗</a></dd>
            </div>)}
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">These European surveys describe reported views and language skills. They are not worldwide estimates or results from WeKnow English.</p>
        </div>
      </section>

      <section className="bg-violet-50/60" aria-labelledby="resources-heading">
        <div className={`${shell} py-6 sm:py-9`}>
          <h2 id="resources-heading" className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Free ESL lesson plans and classroom games
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
            {resources.map(({ href, title, summary }) => (
              <li key={href}>
                <Link href={href} className={`${focus} group block h-full rounded-2xl border border-violet-200 bg-white p-4 outline-violet-700 hover:border-violet-500 sm:p-5`}>
                  <h3 className="text-base font-extrabold leading-snug text-violet-900 group-hover:underline">
                    {title} <span aria-hidden="true">→</span>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{summary}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-violet-200 pt-4 text-sm leading-relaxed text-slate-700">
            Built by <Link href="/about" className={`${focus} rounded-sm font-extrabold text-violet-900 outline-violet-700 underline underline-offset-4`}>Brady Myers, M.Ed.</Link>, an English teacher and curriculum designer.
          </p>
        </div>
      </section>
    </>
  );
}
