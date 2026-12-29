import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, ClipboardCheck, GraduationCap, Pencil, Users, Video } from "lucide-react";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { TeacherIntentFinder } from "./TeacherIntentFinder";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_FAQS } from "@/lib/marketing/teacher-platform";

const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";
const primary = `${focus} inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#226784] px-5 py-3 text-center text-base leading-snug font-bold text-white hover:bg-[#19536c] sm:w-auto`;
const textLink = `${focus} inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-bold leading-snug text-[#205b78] underline-offset-4 hover:underline`;
type FeatureId = typeof TEACHER_PLATFORM_FEATURES[number]["id"];

const featureIcons = {
  library: BookOpen, create: Pencil, live: Video, homework: ClipboardCheck, classes: Users, attendance: CalendarCheck,
};
const workflow = [
  { id: "prepare", number: "01", title: "Prepare & create", image: "/brand/prepare.webp",
    intro: "Choose one language goal. Reuse or adapt teaching materials.",
    featureIds: ["library", "create"] as FeatureId[],
    link: { href: "/articles/create-esl-vocabulary-activities", label: "Vocabulary activity guide" } },
  { id: "teach", number: "02", title: "Teach & collaborate", image: "/brand/teach.webp",
    intro: "Give every learner time to speak, practise and receive feedback.",
    featureIds: ["live", "attendance"] as FeatureId[],
    link: { href: "/teach-english-online", label: "45-minute small-group lesson" } },
  { id: "assign", number: "03", title: "Assign & review", image: "/brand/review.webp",
    intro: "Link practice to your class and decide what to teach next.",
    featureIds: ["classes", "homework"] as FeatureId[],
    link: { href: "/english-learning-for-kids-at-home", label: "Support practice at home" } },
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
            <div className="mt-3 flex flex-col items-start gap-2 sm:mt-5">
              <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_intro_beta", userRole: "teacher" }} className={primary}>
                <GraduationCap size={19} aria-hidden="true" />Create a free teacher account
              </TrackedMarketingLink>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-[#dce7d1] px-3 py-1.5 text-xs leading-snug font-bold text-[#314c31]"><Users size={15} aria-hidden="true" className="shrink-0" />Free Teacher Beta · one teacher, up to three students</p>
              <div className="flex flex-wrap items-center gap-x-3">
                <Link href="/resources/around-town/directions-practice" className={textLink + " -mt-1"}>Try a free sample activity <ArrowRight size={16} aria-hidden="true" /></Link>
                <span className="text-xs text-[#526876]">No sign-in needed to play the sample.</span>
              </div>
            </div>
          </div>
          <TeacherIntentFinder />
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className={`${shell} py-5 sm:py-7`}>
        <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-1">
          <div><h2 id="workflow-heading" className="font-serif text-2xl font-bold sm:text-3xl">One connected teaching workflow</h2><p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-[#526876]">Start with one learning objective. Choose the tools that fit your lesson.</p></div>
          <Link href="/resources" className={textLink}>Browse free resources <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        <nav aria-label="English teaching tools" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {TEACHER_PLATFORM_FEATURES.map(feature => {
            const Icon = featureIcons[feature.id];
            return <a key={feature.id} href={"#" + feature.id} className={`${focus} flex min-h-12 min-w-0 items-center gap-2 rounded-xl border border-[#d8e0df] bg-white p-2 text-xs font-bold leading-snug text-[#36566a] hover:border-[#286582] sm:text-sm`}><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#e5eef0] text-[#286582]"><Icon size={17} aria-hidden="true" /></span>{feature.title}</a>;
          })}
        </nav>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {workflow.map(stage => (
            <article key={stage.id} id={stage.id} className="min-w-0 rounded-2xl border border-[#d8e0df] bg-[#fffdfa] p-4">
              <div className="flex items-center gap-3">
                <Image src={stage.image} alt="" width={96} height={64} unoptimized loading="lazy" className="w-20 shrink-0 rounded-lg object-cover" />
                <div><p className="text-xs font-bold text-[#286582]">{stage.number}</p><h3 className="font-serif text-xl font-bold leading-tight">{stage.title}</h3><p className="mt-1 text-xs leading-relaxed text-[#526876]">{stage.intro}</p></div>
              </div>
              <div className="mt-3">
                {stage.featureIds.map(id => {
                  const feature = TEACHER_PLATFORM_FEATURES.find(item => item.id === id)!;
                  return <section id={feature.id} key={feature.id} className="scroll-mt-6 border-t border-[#d8e0df] py-2.5">
                    <h4 className="text-sm font-extrabold text-[#17354a]">{feature.title}</h4>
                    {"scope" in feature && <p className="mt-1 text-xs font-bold text-[#416b4a]">Main virtual classroom · separate from the three-student Beta live room</p>}
                    <p className="mt-1 text-xs leading-relaxed text-[#526876] sm:text-sm">{feature.summary}</p>
                    <details className="mt-1">
                      <summary className={`${focus} min-h-11 cursor-pointer py-2 text-xs font-bold text-[#205b78]`}>How it works</summary>
                      <p className="text-sm leading-relaxed text-[#526876]">{feature.detail}</p>
                    </details>
                    <Link href={feature.href} className={textLink}>{feature.link}<ArrowRight size={15} aria-hidden="true" /></Link>
                  </section>;
                })}
              </div>
              <div className="border-t border-[#d8e0df] pt-1">
                <Link href={stage.link.href} className={textLink}>{stage.link.label}<ArrowRight size={15} aria-hidden="true" /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="example-heading" className={`${shell} pb-5`}>
        <details className="rounded-2xl border border-[#d8e0df] bg-[#eaf1ef] px-4 py-2 sm:px-6">
          <summary id="example-heading" className={`${focus} min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a] sm:text-xl`}>See one learning objective, from class to homework</summary>
          <div className="pb-4">
            <p className="text-sm leading-relaxed text-[#385367]"><strong>Example objective:</strong> students can name familiar animals and describe one feature using “It has.”</p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Prepare</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Choose useful words from the <Link href="/resources/animals" className="text-[#205b78] underline">Animals teaching pack</Link>.</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Teach</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Use pictures and ask every learner to name an animal and describe one feature.</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Assign</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Send a short word-meaning or spelling task to revisit the same language.</p></li>
              <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Review</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Check responses alongside what you heard in class; repeat confusing words and try a different animal.</p></li>
            </ol>
            <p className="mt-3 text-sm leading-relaxed text-[#385367]">A correct answer in a game is one piece of evidence. Listening to a student use the word in a sentence helps you judge whether they can apply it.</p>
          </div>
        </details>
        <details className="mt-2 rounded-2xl border border-[#d8e0df] bg-white px-4 py-2 sm:px-6">
          <summary id="tutor-planning-heading" className={`${focus} min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a] sm:text-xl`}>What to look for in an online classroom for language tutors</summary>
          <ul className="grid gap-3 pb-2 sm:grid-cols-3">
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">Before:</strong> prepare the same target language once, then choose practice that fits the learner. See the <Link href="/articles/create-esl-vocabulary-activities" className="text-[#205b78] underline">vocabulary activity guide</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">During:</strong> show the language clearly, hear each learner and give them time to respond. Try the <Link href="/teach-english-online" className="text-[#205b78] underline">small-group example</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">After:</strong> revisit the objective and look at student responses before teaching again.</li>
          </ul>
          <p className="pb-3 text-sm leading-relaxed text-[#526876]">A video call alone may be enough for conversation. Use additional tools when you need to connect preparation, live teaching and independent practice without losing the learning objective.</p>
        </details>
      </section>

      <section aria-labelledby="beta-heading" className={`${shell} pb-5`}>
        <div className="grid items-center gap-3 rounded-2xl border border-[#d8e0df] bg-[#e5eef0] p-4 sm:p-5 lg:grid-cols-[1fr_auto]">
          <div><h2 id="beta-heading" className="font-serif text-xl font-bold sm:text-2xl">Start with free Teacher Beta</h2><p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[#385367]">Create your class, share a join code, build and assign practice. The Beta live room supports one teacher and up to three students.</p><p className="mt-2 max-w-[64ch] text-xs leading-relaxed text-[#526876]">Automatic attendance belongs to the main virtual classroom, separate from the Beta live room. Check the classroom options in your account.</p></div>
          <div className="flex flex-col items-start"><TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_beta", userRole: "teacher" }} className={primary}>Start with Teacher Beta<ArrowRight size={17} aria-hidden="true" /></TrackedMarketingLink><Link href="/resources/daily-routines#daily-routines-quiz" className={textLink}>Try the free picture quiz instead</Link></div>
        </div>
      </section>

      <section aria-labelledby="questions-heading" className={`${shell} pb-7`}>
        <h2 id="questions-heading" className="font-serif text-xl font-bold sm:text-2xl">Questions teachers ask</h2>
        {TEACHER_PLATFORM_FAQS.map(faq => <details key={faq.question} className="mt-2 rounded-xl border border-[#d8e0df] bg-white px-4 py-1"><summary className={`${focus} min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]`}>{faq.question}</summary><p className="pb-3 text-sm leading-relaxed text-[#526876]">{faq.answer}</p></details>)}
        <p className="mt-4 text-xs leading-relaxed text-[#526876]">Built by <Link href="/about" className="font-bold text-[#205b78] underline">Brady Myers, M.Ed.</Link>, an English teacher and curriculum designer.</p>
      </section>
    </main>
    <SiteFooter compact condensed />
  </div>;
}
