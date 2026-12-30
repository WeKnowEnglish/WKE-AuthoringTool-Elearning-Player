import { ArrowRight, BookOpen, House, Pencil, Video, ClipboardCheck, Users, CalendarCheck, Gamepad2, Clock, GraduationCap, LibraryBig, LayoutGrid, MonitorPlay } from "lucide-react";
import Link from "next/link";
import { LANGUAGE_LEARNING_STATISTICS } from "@/lib/marketing/language-learning-statistics";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_PATH } from "@/lib/marketing/teacher-platform";
import { TrackedMarketingLink } from "./HomepageAnalytics";
import { TeacherProductTour } from "./TeacherProductTour";
import { HomepageLeadDialog } from "./HomepageLeadDialog";

const featureIcons = { library: BookOpen, create: Pencil, live: Video, homework: ClipboardCheck, classes: Users, attendance: CalendarCheck };
const featureLabels = {
  library: ["Teaching library", "Ready-made materials"],
  create: ["Create activities", "Make it your own"],
  live: ["Live teaching", "Up to 3 students in Beta"],
  homework: ["Homework", "Assign and review"],
  classes: ["Manage classes", "Students and results"],
  attendance: ["Attendance", "Main virtual classroom"],
};
const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";
const textLink = `${focus} inline-flex min-h-11 items-center gap-1 rounded-sm font-bold text-[#205b78] underline-offset-4 hover:underline`;
const tileBase = `${focus} group flex min-h-[68px] min-w-0 items-center gap-2 rounded-xl border border-[#d8e0df] px-2.5 py-2.5 text-[#205b78] sm:min-h-[76px] sm:gap-3 sm:px-3`;
const tile = `${tileBase} bg-white/90 hover:bg-white`;
const iconBase = "flex size-9 shrink-0 items-center justify-center rounded-lg sm:size-10";
const icon = `${iconBase} bg-[#e0edf2] text-[#2e6a83]`;
const butterIcon = `${iconBase} bg-[#f5ebcf] text-[#52602e]`;
const toolkitIcon = `${iconBase} bg-[#efeaf4] text-[#514575]`;
const resources = [
  { href: "/resources/daily-routines", title: "Daily routines", full: "Daily Routines ESL lesson plans", Icon: Clock, iconClass: butterIcon },
  { href: "/articles/no-prep-english-games", title: "No-prep games", full: "No-prep English games", Icon: Gamepad2, iconClass: icon },
  { href: "/teach-english-online", title: "Teach English online", full: "How to teach English online to kids", Icon: MonitorPlay, iconClass: icon },
  { href: "/resources/daily-routines#daily-routines-quiz", title: "Picture quiz", full: "Play the free Daily Routines picture quiz", Icon: LayoutGrid, iconClass: butterIcon, id: "daily-routines-quiz" },
] as const;

export function TeacherHomepage() {
  return (
    <div className="bg-[#f7f5f0] text-[#17354a]">
      <section aria-labelledby="home-heading" className="border-b border-[#d4e2e8] bg-[#e8f0f4]">
        <div className={`${shell} grid items-center gap-4 py-5 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:gap-12`}>
          <div className="min-w-0">
            <h1 id="home-heading" tabIndex={-1} className="font-serif text-[clamp(2rem,4.6vw,4.125rem)] leading-[1.07] font-bold tracking-tight text-[#142e42] sm:max-w-[17ch]">
              An online ESL classroom built for teachers.
            </h1>
            <p className="mt-3 max-w-[39ch] text-[clamp(1rem,1.6vw,1.25rem)] leading-6 text-[#385367] sm:mt-4 sm:leading-relaxed">
              Connect live lessons, easy prep and homework in one collaborative learning space.
            </p>
            <div className="mt-4 flex flex-col items-start gap-2 sm:mt-6">
              <TrackedMarketingLink
                href="/teacher/signup"
                event="teacher_signup_start"
                eventProps={{ cta: "homepage_beta", userRole: "teacher" }}
                className={`${focus} inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#226784] px-4 py-3 text-center text-base leading-snug font-bold text-white shadow-sm hover:bg-[#19536c] sm:w-auto sm:px-6`}
              >
                <GraduationCap aria-hidden="true" size={20} className="shrink-0" />Create a free teacher account
              </TrackedMarketingLink>
              <p className="flex items-center gap-1.5 text-xs leading-snug font-semibold text-[#526876]"><Users size={15} aria-hidden="true" className="shrink-0" />Free Teacher Beta · live groups up to 3 students</p>
              <HomepageLeadDialog />
            </div>
          </div>
          <div id="starter-activities" className="min-w-0 scroll-mt-4">
            <TeacherProductTour />
          </div>
        </div>
      </section>

      <section aria-label="Student and parent access" className={`${shell} py-4 sm:py-6`}>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <TrackedMarketingLink
            href="/students" event="audience_student_click" eventProps={{ cta: "homepage_student", userRole: "student" }}
            aria-label="Students: start learning" className={tile}
          >
            <span className={icon}><BookOpen size={21} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm leading-tight font-bold sm:text-lg">Students</span><span className="block text-xs leading-tight text-[#526876]">Start learning</span></span>
            <ArrowRight aria-hidden="true" size={14} className="hidden shrink-0 sm:block" />
          </TrackedMarketingLink>
          <TrackedMarketingLink
            href="/parents" event="audience_parent_click" eventProps={{ cta: "homepage_parent", userRole: "parent" }}
            aria-label="Parents: find English classes" className={`${tileBase} bg-[#e8efe5] hover:bg-[#edf3ea]`}
          >
            <span className={`${iconBase} bg-[#dce8d7] text-[#3e6548]`}><House size={21} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm leading-tight font-bold sm:text-lg">Parents</span><span className="block text-xs leading-tight text-[#526876]">Find classes</span></span>
            <ArrowRight aria-hidden="true" size={14} className="hidden shrink-0 sm:block" />
          </TrackedMarketingLink>
        </div>
      </section>

      <section aria-labelledby="resources-heading" className={`${shell} pt-3 pb-6 sm:pt-5 sm:pb-10`}>
        <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 sm:mb-2">
              <h2 id="resources-heading" aria-label="Free ESL lesson plans and classroom games" className="font-serif text-xl font-bold sm:text-2xl">Free ESL resources</h2>
              <TrackedMarketingLink href="/resources" event="audience_teacher_click" eventProps={{ cta: "homepage_resources", userRole: "teacher" }} aria-label="Explore free resources" className={`${textLink} text-xs sm:text-sm`}>Browse all <ArrowRight aria-hidden="true" size={15} /></TrackedMarketingLink>
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {resources.map(resource => {
                const { href, title, full, Icon, iconClass } = resource;
                return <li key={href} id={"id" in resource ? resource.id : undefined} className="scroll-mt-4"><Link href={href} aria-label={full} className={tile}><span className={iconClass}><Icon size={20} aria-hidden="true" /></span><span className="min-w-0 text-[13px] leading-tight font-bold sm:text-sm">{title}</span></Link></li>;
              })}
            </ul>
          </div>
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 sm:mb-2">
              <h2 id="platform-heading" className="font-serif text-xl font-bold sm:text-2xl">Your teaching toolkit</h2>
              <Link href={TEACHER_PLATFORM_PATH} aria-label="See the complete English teaching workflow" className={`${textLink} text-xs sm:text-sm`}>See all <ArrowRight aria-hidden="true" size={15} /></Link>
            </div>
            <ul data-homepage-features className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {TEACHER_PLATFORM_FEATURES.map(feature => {
                const Icon = featureIcons[feature.id];
                const [title, note] = featureLabels[feature.id];
                return <li key={feature.id}>
                  <Link href={`${TEACHER_PLATFORM_PATH}#${feature.id}`} className={tile}>
                    <span className={toolkitIcon}><Icon size={20} aria-hidden="true" /></span>
                    <span className="min-w-0 text-[13px] leading-tight font-bold sm:text-sm">{title}<span className="sr-only">: {note}</span></span>
                  </Link>
                </li>;
              })}
            </ul>
            <Link href="/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary" className={`${textLink} text-xs sm:text-sm`}><LibraryBig aria-hidden="true" size={16} />Open the WKE Library</Link>
          </div>
        </div>
        <details className="mt-6 rounded-xl border border-[#e1dbd2] bg-[#f2eee7] px-3 sm:mt-8 sm:px-5">
          <summary className={`${focus} flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-[#36566a]`}><BookOpen size={17} aria-hidden="true" />Why language learning matters</summary>
          <section aria-labelledby="language-learning-heading" data-language-learning-statistics className="pb-4 sm:pb-5">
            <h2 id="language-learning-heading" className="font-serif text-xl font-bold">Language skills reach beyond the classroom</h2>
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
