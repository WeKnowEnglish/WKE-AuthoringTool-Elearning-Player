import { ArrowDown } from "lucide-react";
import Link from "next/link";
import { DailyRoutinesSample } from "./DailyRoutinesSample";
import { TrackedMarketingLink } from "./HomepageAnalytics";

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
  ["Choose", "Start with a ready-made activity from the WKE Library."],
  ["Assign", "Invite students with a class code and share the activity."],
  ["Review", "Check responses to decide what to practice next."],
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
              Ready-to-use{" "}<span className="block">ESL activities</span>{" "}<span className="block text-violet-200">for your class.</span>
            </h1>
            <p className="mt-4 max-w-[42ch] text-base leading-relaxed text-violet-100 sm:text-lg">
              Try a picture quiz, grab an editable lesson plan, or assign ready-made English practice to your students.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a href="#daily-routines-quiz" className={`${focus} inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-violet-950 outline-white hover:bg-violet-100`}>
                Try the free quiz <ArrowDown size={16} aria-hidden="true" />
              </a>
              <TrackedMarketingLink
                href="/teacher/signup"
                event="teacher_signup_start"
                eventProps={{ cta: "homepage_beta", userRole: "teacher" }}
                className={`${focus} inline-flex min-h-12 items-center gap-2 rounded-xl px-1.5 py-2.5 text-sm font-extrabold text-white outline-white underline decoration-violet-300 underline-offset-4 hover:text-violet-200`}
              >
                Explore Teacher Beta <span aria-hidden="true">→</span>
              </TrackedMarketingLink>
            </div>
          </div>

          <div id="starter-activities" className="min-w-0 scroll-mt-4">
            <DailyRoutinesSample />
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white" aria-labelledby="workflow-heading">
        <div className={`${shell} py-9 sm:py-12`}>
          <h2 id="workflow-heading" className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Bring one activity to class
          </h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-6">
            {steps.map(([title, body], index) => (
              <li key={title} className="flex items-start gap-3">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-800">{index + 1}</span>
                <div>
                  <h3 className="font-extrabold text-slate-950">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary" className={`${focus} mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-extrabold text-violet-800 outline-violet-700 underline underline-offset-4`}>
            Open the WKE Library <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="bg-violet-50/60" aria-labelledby="resources-heading">
        <div className={`${shell} py-9 sm:py-12`}>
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
