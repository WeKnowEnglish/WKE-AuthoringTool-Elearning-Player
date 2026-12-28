import { ArrowRight, BookOpen, House, Pencil, Video, ClipboardCheck, Users, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { LANGUAGE_LEARNING_STATISTICS } from "@/lib/marketing/language-learning-statistics";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_PATH } from "@/lib/marketing/teacher-platform";
import { TrackedMarketingLink } from "./HomepageAnalytics";
import { TeacherProductTour } from "./TeacherProductTour";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";

const featureIcons = { library: BookOpen, create: Pencil, live: Video, homework: ClipboardCheck, classes: Users, attendance: CalendarCheck };
const featureLabels = {
  library: ["Teaching library", "Ready-made materials"],
  create: ["Activity creation", "Make it your own"],
  live: ["Live teaching", "Up to 3 students in Beta"],
  homework: ["Homework", "Assign and review"],
  classes: ["Class management", "Students and results"],
  attendance: ["Attendance", "Main virtual classroom"],
};
const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";
const textLink = `${focus} inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-[#205b78] underline-offset-4 hover:underline`;
const resources = [
  { href: "/resources/daily-routines", title: "Daily Routines ESL lesson plans" },
  { href: "/articles/no-prep-english-games", title: "No-prep English games" },
  { href: "/teach-english-online", title: "How to teach English online to kids" },
] as const;

export function TeacherHomepage() {
  return (
    <div className="bg-[#f7f5f0] text-[#17354a]">
      <section aria-labelledby="home-heading" className={`${shell} pt-5 pb-3 sm:pt-12 sm:pb-7`}>
        <div className="grid items-center gap-3 sm:gap-6 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:gap-12">
          <div className="min-w-0">
            <h1 id="home-heading" className="font-serif text-[clamp(2rem,4.6vw,4.125rem)] leading-[1.07] font-bold tracking-tight text-[#142e42] sm:max-w-[17ch]">
              An online ESL classroom built for teachers.
            </h1>
            <p className="mt-3 max-w-[39ch] text-[clamp(1rem,1.6vw,1.25rem)] leading-6 text-[#385367] sm:mt-4 sm:leading-relaxed">
              Connect live lessons, easy prep and homework in one collaborative learning space.
            </p>
            <div className="mt-4 flex flex-col items-start sm:mt-7 sm:gap-1">
              <TrackedMarketingLink
                href="/teacher/signup"
                event="teacher_signup_start"
                eventProps={{ cta: "homepage_beta", userRole: "teacher" }}
                className={`${focus} inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#226784] px-5 py-3 text-center text-base leading-snug font-bold text-white shadow-sm hover:bg-[#19536c] sm:w-auto sm:px-6`}
              >
                Create a free teacher account
              </TrackedMarketingLink>
              <p className="mt-2 text-xs leading-snug font-semibold text-[#526876]">Free Teacher Beta · live groups up to 3 students</p>
              <TrackedMarketingLink
                href="/resources"
                event="audience_teacher_click"
                eventProps={{ cta: "homepage_resources", userRole: "teacher" }}
                className={`${textLink} text-sm sm:text-base`}
              >
                Explore free resources <ArrowRight aria-hidden="true" size={16} />
              </TrackedMarketingLink>
              <AdultContactForm purpose="teacher_beta" placement="homepage" />
            </div>
          </div>
          <div id="starter-activities" className="min-w-0 scroll-mt-4">
            <TeacherProductTour />
          </div>
        </div>
      </section>

      <section aria-label="Student and parent access" className={`${shell} py-2 sm:py-3`}>
        <div className="grid divide-y divide-[#d8e0df] border-y border-[#d8e0df] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <TrackedMarketingLink
            href="/students"
            event="audience_student_click"
            eventProps={{ cta: "homepage_student", userRole: "student" }}
            className={`${focus} group flex min-h-14 items-center gap-2 px-1 py-2 sm:min-h-[72px] sm:gap-3 sm:px-5 sm:py-3`}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e6eff2] text-[#2e6a83] sm:size-12"><BookOpen size={23} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block font-serif text-lg leading-tight font-bold sm:text-xl">Students: start learning</span><span className="mt-0.5 hidden text-sm leading-snug text-[#526876] sm:block">Practise English or join your class.</span></span>
            <ArrowRight aria-hidden="true" size={20} className="shrink-0 text-[#246580] group-hover:translate-x-0.5 motion-reduce:transform-none" />
          </TrackedMarketingLink>
          <TrackedMarketingLink
            href="/parents"
            event="audience_parent_click"
            eventProps={{ cta: "homepage_parent", userRole: "parent" }}
            className={`${focus} group flex min-h-14 items-center gap-2 px-1 py-2 sm:min-h-[72px] sm:gap-3 sm:px-5 sm:py-3`}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e9ede3] text-[#4a7053] sm:size-12"><House size={23} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block font-serif text-lg leading-tight font-bold sm:text-xl">Parents: find English classes</span><span className="mt-0.5 hidden text-sm leading-snug text-[#526876] sm:block">Explore teacher-guided learning.</span></span>
            <ArrowRight aria-hidden="true" size={20} className="shrink-0 text-[#246580] group-hover:translate-x-0.5 motion-reduce:transform-none" />
          </TrackedMarketingLink>
        </div>
      </section>

      <section aria-labelledby="resources-heading" className={`${shell} pt-4 pb-7`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="resources-heading" className="font-serif text-xl font-bold sm:text-2xl">Free ESL lesson plans and classroom games</h2>
          <Link href="/resources" className={`${textLink} text-sm`}>Browse all resources <ArrowRight aria-hidden="true" size={15} /></Link>
        </div>
        <ul className="grid gap-x-5 sm:grid-cols-3">
          {resources.map(({ href, title }) => (
            <li key={href}><Link href={href} className={`${textLink} text-sm leading-snug`}>{title} <ArrowRight aria-hidden="true" size={15} className="shrink-0" /></Link></li>
          ))}
        </ul>
        {/* Retain old inbound hash targets without loading the interactive quiz in the hero. */}
        <div id="daily-routines-quiz" className="scroll-mt-4">
          <Link
            href="/resources/daily-routines#daily-routines-quiz"
            className={`${textLink} text-sm`}
          >
            Play the free Daily Routines picture quiz <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 border-t border-[#d8e0df] pt-2">
          <Link href={TEACHER_PLATFORM_PATH} className={`${textLink} text-sm`}>See the complete English teaching workflow <ArrowRight aria-hidden="true" size={15} /></Link>
          <Link href="/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary" className={`${textLink} text-sm`}>Open the WKE Library <ArrowRight aria-hidden="true" size={15} /></Link>
        </div>

        <details className="mt-2 border-t border-[#d8e0df] py-2">
          <summary className={`${focus} min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]`}>More about the teaching platform</summary>
          <h2 id="platform-heading" className="font-serif text-xl font-bold">More of your teaching day, in one place</h2>
          <p className="mt-2 text-sm text-[#526876]">Prepare, teach, assign and review, with one connected teaching workflow.</p>
          <ul data-homepage-features className="mt-3 grid gap-x-5 sm:grid-cols-2 lg:grid-cols-3">
            {TEACHER_PLATFORM_FEATURES.map(feature => {
              const Icon = featureIcons[feature.id];
              const [title, note] = featureLabels[feature.id];
              return <li key={feature.id}>
                <Link href={`${TEACHER_PLATFORM_PATH}#${feature.id}`} className={`${focus} flex min-h-12 items-center gap-2 rounded-sm py-2 text-[#205b78] hover:underline`}>
                  <Icon size={18} aria-hidden="true" className="shrink-0" />
                  <span><span className="block text-sm font-bold">{title}</span><span className="block text-xs text-[#526876]">{note}</span></span>
                </Link>
              </li>;
            })}
          </ul>
          <section aria-labelledby="language-learning-heading" data-language-learning-statistics className="mt-5 border-t border-[#d8e0df] pt-4">
            <h2 id="language-learning-heading" className="font-serif text-xl font-bold">Language skills reach beyond the classroom</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#526876]">Help students build the curiosity and confidence to keep using languages throughout their lives.</p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-3">
              {LANGUAGE_LEARNING_STATISTICS.map(stat => <div key={stat.title} className="rounded-xl border border-[#d8e0df] bg-white p-3">
                <dt className="text-sm font-bold">{stat.title}</dt>
                <dd className="mt-1 text-2xl font-bold text-[#205b78]">{stat.value}</dd>
                <dd className="mt-1 text-sm text-[#526876]">{stat.description}</dd>
                <dd className="mt-1 text-xs text-[#526876]">{stat.population}<br /><a href={stat.href} className={`${textLink} text-xs`}>{stat.source} ↗</a></dd>
              </div>)}
            </dl>
            <p className="mt-2 text-xs text-[#526876]">These European surveys describe reported views and language skills. They are not worldwide estimates or results from WeKnow English.</p>
          </section>
        </details>
      </section>
    </div>
  );
}
