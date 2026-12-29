import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, ChevronDown, ClipboardCheck, Pencil, Video, Users } from "lucide-react";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { TeacherIntentFinder } from "./TeacherIntentFinder";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_FAQS } from "@/lib/marketing/teacher-platform";

const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";
const primary = `${focus} inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#226784] px-7 py-3 text-center text-lg leading-snug font-bold text-white hover:bg-[#19536c] sm:w-auto`;
const textLink = `${focus} inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-bold leading-snug text-[#205b78] underline-offset-4 hover:underline`;
type FeatureId = typeof TEACHER_PLATFORM_FEATURES[number]["id"];

const featureIcons = {
  library: BookOpen, create: Pencil, live: Video, homework: ClipboardCheck, classes: Users, attendance: CalendarCheck,
};
const workflow = [
  { id: "prepare", title: "Prepare & create", image: "/brand/prepare.webp",
    featureIds: ["library", "create"] as FeatureId[] },
  { id: "teach", title: "Teach & collaborate", image: "/brand/teach.webp",
    featureIds: ["live", "attendance"] as FeatureId[] },
  { id: "assign", title: "Assign & review", image: "/brand/review.webp",
    featureIds: ["classes", "homework"] as FeatureId[] },
] as const;

export function TeacherAcquisitionLanding() {
  return <div className="min-h-dvh bg-[#faf8f4] text-[#17354a]">
    <LandingHeader compact />
    <main>
      <section aria-labelledby="teacher-platform-heading" className="border-b border-[#e0e3dc] bg-[#f1ece5]">
        <div className={`${shell} grid items-center gap-4 py-5 sm:gap-6 sm:py-8 lg:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)] lg:gap-8`}>
          <div className="min-w-0">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#205b78]">For teachers and independent tutors</p>
            <h1 id="teacher-platform-heading" className="max-w-[22ch] font-serif text-[clamp(2rem,4.1vw,3.65rem)] leading-[1.07] font-bold tracking-tight text-[#142e42] lg:text-[clamp(2rem,3.4vw,3.05rem)]">Online ESL classroom &amp; teaching tools.</h1>
            <p className="mt-2 max-w-[37ch] text-[clamp(1rem,1.6vw,1.2rem)] leading-snug text-[#385367] sm:mt-3">Prepare. Teach. Assign. One connected learning space for your classes.</p>
            <div className="mt-3 flex flex-col items-start gap-1.5 sm:mt-5">
              <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_intro_beta", userRole: "teacher" }} className={primary}>
                Start teaching <ArrowRight size={20} aria-hidden="true" />
              </TrackedMarketingLink>
              <p className="text-xs font-semibold text-[#314c31]">Free Teacher Beta · 1 teacher, up to 3 students</p>
            </div>
          </div>
          <TeacherIntentFinder />
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className={`${shell} py-4 sm:py-6`}>
        <h2 id="workflow-heading" className="font-serif text-xl font-bold sm:text-2xl">Your teaching toolkit</h2>
        <div className="mt-2 grid gap-2 lg:grid-cols-3">
          {workflow.map(stage => (
            <article key={stage.id} id={stage.id} className="grid min-w-0 grid-cols-[76px_minmax(0,1fr)] items-center gap-2 rounded-xl border border-[#d8e0df] bg-[#fffdfa] px-2 py-1.5 sm:grid-cols-[90px_minmax(0,1fr)]">
              <div className="min-w-0 self-start pt-1">
                <Image src={stage.image} alt="" width={96} height={64} unoptimized loading="lazy" className="w-full rounded-lg object-cover" />
                <h3 className="mt-1 text-center text-xs font-bold leading-tight text-[#17354a]">{stage.title}</h3>
              </div>
              <div className="min-w-0 self-start">
                {stage.featureIds.map(id => {
                  const feature = TEACHER_PLATFORM_FEATURES.find(item => item.id === id)!;
                  const Icon = featureIcons[id];
                  return <details id={feature.id} key={id} className="group scroll-mt-6 border-t border-[#e6e9e4] first-of-type:border-t-0">
                    <summary className={`${focus} flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm py-1 text-xs font-bold leading-snug text-[#17354a] [&::-webkit-details-marker]:hidden sm:text-sm`}>
                      <Icon size={15} className="shrink-0 text-[#286582]" aria-hidden="true" />
                      <span className="min-w-0 flex-1">{feature.title}</span>
                      <ChevronDown size={14} className="shrink-0 text-[#286582] group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <div className="pb-2">
                      <p className="text-sm leading-relaxed text-[#526876]">{feature.summary}</p>
                      <p className="mt-2 text-sm leading-relaxed text-[#526876]">{feature.detail}</p>
                      <Link href={feature.href} className={textLink}>{feature.link}<ArrowRight size={15} className="shrink-0" aria-hidden="true" /></Link>
                    </div>
                  </details>;
                })}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="training-heading" className={`${shell} pb-3`}>
        <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl border border-[#d8e0df] bg-[#eaf1ef] px-4 py-2 sm:px-6">
          <div><h2 id="training-heading" className="font-serif text-lg font-bold">New to online ESL teaching?</h2><p className="text-sm text-[#385367]">Start with a free practical teacher-training module.</p></div>
          <Link href="/teacher-training" className={textLink}>Explore teacher training <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </section>

      <section aria-labelledby="example-heading" className={`${shell} pb-3`}>
        <details className="rounded-2xl border border-[#d8e0df] bg-[#eaf1ef] px-4 py-2 sm:px-6">
          <summary id="example-heading" className={`${focus} min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a] sm:text-xl`}>How it works: one lesson</summary>
          <div className="pb-4">
            <p className="text-sm leading-relaxed text-[#385367]"><strong>Example objective:</strong> students can name familiar animals and describe one feature using “It has.”</p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Prepare</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Choose useful words from the <Link href="/resources/animals" className="text-[#205b78] underline">Animals teaching pack</Link> or <Link href="/resources/around-town/directions-practice" className="text-[#205b78] underline">try a free directions activity</Link> (no sign-in needed).</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Teach</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Use pictures and ask every learner to name an animal and describe one feature.</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Assign</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Send a short word-meaning or spelling task to revisit the same language.</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Review</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Check responses alongside what you heard in class; repeat confusing words and try a different animal.</p></li>
            </ol>
            <p className="mt-3 text-sm leading-relaxed text-[#385367]">A correct answer in a game is one piece of evidence. Listening to a student use the word in a sentence helps you judge whether they can apply it.</p>
          </div>
        </details>
        <details className="mt-2 rounded-2xl border border-[#d8e0df] bg-white px-4 py-2 sm:px-6">
          <summary id="tutor-planning-heading" className={`${focus} min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a] sm:text-xl`}>Practical teaching guides</summary>
          <ul className="grid gap-3 pb-2 sm:grid-cols-3">
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">Before:</strong> prepare the same target language once, then choose practice that fits the learner. See the <Link href="/articles/create-esl-vocabulary-activities" className="text-[#205b78] underline">vocabulary activity guide</Link> or play the <Link href="/resources/daily-routines#daily-routines-quiz" className="text-[#205b78] underline">free Daily Routines picture quiz</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">During:</strong> show the language clearly, hear each learner and give them time to respond. Try the <Link href="/teach-english-online" className="text-[#205b78] underline">small-group example</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">After:</strong> revisit the objective and look at student responses before teaching again.</li>
          </ul>
          <p className="pb-3 text-sm leading-relaxed text-[#526876]">A video call alone may be enough for conversation. Use additional tools when you need to connect preparation, live teaching and independent practice without losing the learning objective.</p>
        </details>
      </section>

      <section aria-labelledby="questions-heading" className={`${shell} pb-3`}>
        <details className="rounded-xl border border-[#d8e0df] bg-white px-4 py-1">
          <summary id="questions-heading" className={`${focus} min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a]`}>Frequently asked questions</summary>
          {TEACHER_PLATFORM_FAQS.map(faq => <details key={faq.question} className="border-t border-[#d8e0df]"><summary className={`${focus} min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]`}>{faq.question}</summary><p className="pb-3 text-sm leading-relaxed text-[#526876]">{faq.answer}</p></details>)}
          <p className="pb-3 text-xs leading-relaxed text-[#526876]">Built by <Link href="/about" className="font-bold text-[#205b78] underline">Brady Myers, M.Ed.</Link>, an English teacher and curriculum designer.</p>
        </details>
      </section>
      <section aria-labelledby="beta-heading" className={`${shell} pb-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d8e0df] bg-[#e5eef0] p-3 sm:p-4">
          <h2 id="beta-heading" className="font-serif text-xl font-bold sm:text-2xl">Ready for your next class?</h2>
          <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_beta", userRole: "teacher" }} className={primary}>Start teaching <ArrowRight size={20} aria-hidden="true" /></TrackedMarketingLink>
        </div>
      </section>
    </main>
    <SiteFooter compact condensed />
  </div>;
}
