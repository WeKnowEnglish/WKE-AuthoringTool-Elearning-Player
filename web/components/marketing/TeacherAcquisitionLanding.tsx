import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, ClipboardCheck, GraduationCap, MessageCircle, Pencil, Users, Video } from "lucide-react";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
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
  {
    id: "prepare", number: "01", title: "Prepare & create",
    intro: "Start with one useful language goal. Reuse a lesson plan, choose a ready-made activity, or build practice from your own word list.",
    image: "/brand/product-tour/activities.webp", mobile: "/brand/product-tour/activities-mobile.webp",
    alt: "WeKnow English activity creation screen with vocabulary practice, quick quiz, picture exploration and lesson tracks.",
    caption: "Product screenshot from a synthetic activity-creation test.",
    featureIds: ["library", "create"] as FeatureId[],
    links: [{ href: "/resources/lesson-plans", label: "Free A1–A2 lesson plans" }, { href: "/articles/create-esl-vocabulary-activities", label: "Vocabulary activity guide" }],
  },
  {
    id: "teach", number: "02", title: "Teach & collaborate",
    intro: "Bring your lesson into the live classroom. Give each learner a chance to speak, use the language and make mistakes with useful feedback.",
    image: "/brand/teach.webp",
    alt: "Illustration of a teacher leading an online lesson with interactive classroom content.",
    caption: "Illustration of a live teaching workflow.",
    featureIds: ["live", "attendance"] as FeatureId[],
    links: [{ href: "/resources/around-town/directions-practice", label: "Try the directions activity" }, { href: "/teach-english-online", label: "45-minute small-group lesson" }],
  },
  {
    id: "assign", number: "03", title: "Assign & review",
    intro: "Connect the class and the follow-up. Revisit the same objective between lessons and use student responses to plan what comes next.",
    image: "/brand/product-tour/homework.webp", mobile: "/brand/product-tour/homework-mobile.webp",
    alt: "WeKnow English homework review screenshot showing fictional students, submission status and a writing review.",
    caption: "Product screenshot with fictional submissions and names.",
    featureIds: ["classes", "homework"] as FeatureId[],
    links: [{ href: "/resources/daily-routines#daily-routines-quiz", label: "Play the free picture quiz" }, { href: "/english-learning-for-kids-at-home", label: "Support practice at home" }],
  },
] as const;

function ProductVisual({ src, mobile, alt, caption, hero = false, illustrated = false }: {
  src: string; mobile?: string; alt: string; caption: string; hero?: boolean; illustrated?: boolean;
}) {
  return <figure className={hero ? "overflow-hidden rounded-2xl border border-[#d4dedd] bg-white p-2 shadow-[0_10px_30px_#142e4214] sm:p-3" : "overflow-hidden rounded-xl border border-[#d8e0df] bg-[#f7f5f0]"}>
    <div className={`relative overflow-hidden rounded-lg bg-[#e9eeeb] ${hero ? "aspect-video" : "aspect-[16/9]"}`}>
      <picture className="absolute inset-0 block">
        {mobile && <source media="(max-width: 639px)" srcSet={mobile} />}
        <Image src={src} alt={alt} fill unoptimized loading={hero ? "eager" : "lazy"} fetchPriority={hero ? "high" : "auto"} sizes={hero ? "(max-width: 1023px) 100vw, 55vw" : "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 32vw"} className={illustrated || hero ? "object-cover" : "object-contain"} />
      </picture>
    </div>
    <figcaption className="px-2 py-2 text-xs leading-snug text-[#526876]">{caption}</figcaption>
  </figure>;
}

export function TeacherAcquisitionLanding() {
  return <div className="min-h-dvh bg-[#faf8f4] text-[#17354a]">
    <LandingHeader compact />
    <main>
      <section aria-labelledby="teacher-platform-heading" className="border-b border-[#e0e3dc] bg-[#f1ece5]">
        <div className={`${shell} grid items-center gap-5 py-5 sm:gap-7 sm:py-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-10 lg:py-7`}>
          <div className="min-w-0">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#205b78]">For English teachers and independent tutors</p>
            <h1 id="teacher-platform-heading" className="max-w-[18ch] font-serif text-[clamp(2rem,4.1vw,3.65rem)] leading-[1.07] font-bold tracking-tight text-[#142e42] lg:max-w-none lg:text-[clamp(2rem,3.4vw,3.05rem)]">Online ESL classroom for teachers &amp; tutors.</h1>
            <p className="mt-3 max-w-[43ch] text-[clamp(1rem,1.6vw,1.2rem)] leading-relaxed text-[#385367]">Prepare useful materials, teach and collaborate live, then assign practice and review learning. All connected around the same lesson goal.</p>
            <div className="mt-4 flex flex-col items-start gap-2 sm:mt-6">
              <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_intro_beta", userRole: "teacher" }} className={primary}>
                <GraduationCap size={19} aria-hidden="true" />Create a free teacher account
              </TrackedMarketingLink>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-[#dce7d1] px-3 py-1.5 text-xs leading-snug font-bold text-[#314c31]"><Users size={15} aria-hidden="true" className="shrink-0" />Free Teacher Beta · one teacher, up to three students</p>
              <Link href="/resources/around-town/directions-practice" className={textLink}>Try a free sample activity <ArrowRight size={16} aria-hidden="true" /></Link>
              <span className="-mt-2 text-xs text-[#526876]">No sign-in needed to play the sample.</span>
            </div>
          </div>
          <ProductVisual src="/brand/product-tour/classroom.webp" mobile="/brand/product-tour/classroom-mobile.webp" alt="Illustrative WeKnow English live classroom showing an interactive vocabulary whiteboard and teacher and student video tiles." caption="WKE classroom demo with AI participants, not a recording of an actual lesson." hero />
        </div>
      </section>

      <section aria-labelledby="workflow-heading" className={`${shell} py-6 sm:py-9`}>
        <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
          <div><h2 id="workflow-heading" className="font-serif text-2xl font-bold sm:text-3xl">One connected teaching workflow</h2><p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-[#526876] sm:text-base">Start small: one class, one learning objective and one activity. Choose the tools that fit your lesson.</p></div>
          <Link href="/resources" className={textLink}>Browse free resources <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>

        <nav aria-label="English teaching tools" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {TEACHER_PLATFORM_FEATURES.map(feature => {
            const Icon = featureIcons[feature.id];
            return <a key={feature.id} href={"#" + feature.id} className={`${focus} flex min-h-12 min-w-0 items-center gap-2 rounded-xl border border-[#d8e0df] bg-white p-2 text-xs font-bold leading-snug text-[#36566a] hover:border-[#286582] sm:text-sm`}><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#e5eef0] text-[#286582]"><Icon size={17} aria-hidden="true" /></span>{feature.title}</a>;
          })}
        </nav>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {workflow.map((stage, index) => (
            <article key={stage.id} id={stage.id} className="min-w-0 rounded-2xl border border-[#d8e0df] bg-[#fffdfa] p-4 sm:p-5">
              <div className="flex items-center gap-2"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#dce9ee] text-sm font-bold text-[#286582]">{stage.number}</span><h3 className="font-serif text-xl font-bold sm:text-2xl">{stage.title}</h3></div>
              <p className="mt-2 text-sm leading-relaxed text-[#526876]">{stage.intro}</p>
              <div className="mt-3"><ProductVisual src={stage.image} mobile={"mobile" in stage ? stage.mobile : undefined} alt={stage.alt} caption={stage.caption} illustrated={index === 1} /></div>
              <div className="mt-4">
                {stage.featureIds.map(id => {
                  const feature = TEACHER_PLATFORM_FEATURES.find(item => item.id === id)!;
                  return <section id={feature.id} key={feature.id} className="scroll-mt-6 border-t border-[#d8e0df] py-3">
                    <h4 className="text-sm font-extrabold text-[#17354a] sm:text-base">{feature.title}</h4>
                    {"scope" in feature && <p className="mt-1 inline-flex rounded-full bg-[#e8eddf] px-2 py-1 text-xs font-bold text-[#416b4a]">{feature.scope}</p>}
                    <p className="mt-1 text-sm leading-relaxed text-[#526876]">{feature.detail}</p>
                    <Link href={feature.href} className={textLink}>{feature.link}<ArrowRight size={15} aria-hidden="true" /></Link>
                  </section>;
                })}
              </div>
              <div className="border-t border-[#d8e0df] pt-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#526876]">Try the next step</p>
                {stage.links.map(resource => <Link key={resource.href} href={resource.href} className={textLink}>{resource.label}<ArrowRight size={15} aria-hidden="true" /></Link>)}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="example-heading" className={`${shell} pb-6`}>
        <div className="rounded-2xl border border-[#d8e0df] bg-[#eaf1ef] p-4 sm:p-6">
          <div className="flex items-center gap-2"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#416b4a]"><MessageCircle size={23} aria-hidden="true" /></span><h2 id="example-heading" className="font-serif text-xl font-bold sm:text-2xl">One objective, from class to homework</h2></div>
          <p className="mt-3 text-sm leading-relaxed text-[#385367]"><strong>Example objective:</strong> students can name familiar animals and describe one feature using “It has.”</p>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Prepare</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Choose useful words from the <Link href="/resources/animals" className="text-[#205b78] underline">Animals teaching pack</Link>.</p></li>
            <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Teach</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Use pictures and ask every learner to name an animal and describe one feature.</p></li>
            <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Assign</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Send a short word-meaning or spelling task to revisit the same language.</p></li>
            <li className="rounded-xl border border-[#d8e0df] bg-white p-3"><h3 className="text-sm font-bold">Review</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">Check responses alongside what you heard in class; repeat confusing words and try a different animal.</p></li>
          </ol>
          <p className="mt-3 text-sm leading-relaxed text-[#385367]">A correct answer in a game is one piece of evidence. Listening to a student use the word in a sentence helps you judge whether they can apply it.</p>
        </div>
      </section>

      <section aria-labelledby="tutor-planning-heading" className={`${shell} pb-6`}>
        <details className="rounded-2xl border border-[#d8e0df] bg-white px-4 py-2 sm:px-6">
          <summary id="tutor-planning-heading" className="min-h-11 cursor-pointer py-2 font-serif text-lg font-bold text-[#17354a] sm:text-xl">What to look for in an online classroom for language tutors</summary>
          <ul className="grid gap-3 pb-2 sm:grid-cols-3">
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">Before:</strong> prepare the same target language once, then choose practice that fits the learner. See the <Link href="/articles/create-esl-vocabulary-activities" className="text-[#205b78] underline">vocabulary activity guide</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">During:</strong> show the language clearly, hear each learner and give them time to respond. Try the <Link href="/teach-english-online" className="text-[#205b78] underline">small-group example</Link>.</li>
            <li className="text-sm leading-relaxed text-[#526876]"><strong className="text-[#17354a]">After:</strong> revisit the objective and look at student responses before teaching again.</li>
          </ul>
          <p className="pb-3 text-sm leading-relaxed text-[#526876]">A video call alone may be enough for conversation. Use additional tools when you need to connect preparation, live teaching and independent practice without losing the learning objective.</p>
        </details>
      </section>

      <section aria-labelledby="beta-heading" className={`${shell} pb-6`}>
        <div className="grid items-center gap-3 rounded-2xl border border-[#d8e0df] bg-[#e5eef0] p-4 sm:p-6 lg:grid-cols-[1fr_auto]">
          <div><h2 id="beta-heading" className="font-serif text-xl font-bold sm:text-2xl">Start with free Teacher Beta</h2><p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-[#385367]">Create a teacher account, invite students with a class code, browse the WKE Library, build vocabulary practice and assign homework. The Beta live room supports one teacher and up to three students.</p><p className="mt-2 max-w-[64ch] text-xs leading-relaxed text-[#526876]">Automatic attendance belongs to the main virtual classroom, separate from the Beta live room. Check the classroom options in your account.</p></div>
          <div className="flex flex-col items-start"><TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_beta", userRole: "teacher" }} className={primary}>Start with Teacher Beta<ArrowRight size={17} aria-hidden="true" /></TrackedMarketingLink><Link href="/resources/daily-routines#daily-routines-quiz" className={textLink}>Try the free picture quiz instead</Link></div>
        </div>
      </section>

      <section aria-labelledby="questions-heading" className={`${shell} pb-8`}>
        <h2 id="questions-heading" className="font-serif text-xl font-bold sm:text-2xl">Questions teachers ask</h2>
        {TEACHER_PLATFORM_FAQS.map(faq => <details key={faq.question} className="mt-2 rounded-xl border border-[#d8e0df] bg-white px-4 py-1"><summary className={`${focus} min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]`}>{faq.question}</summary><p className="pb-3 text-sm leading-relaxed text-[#526876]">{faq.answer}</p></details>)}
        <p className="mt-4 text-xs leading-relaxed text-[#526876]">Built by <Link href="/about" className="font-bold text-[#205b78] underline">Brady Myers, M.Ed.</Link>, an English teacher and curriculum designer.</p>
      </section>
    </main>
    <SiteFooter compact condensed />
  </div>;
}
