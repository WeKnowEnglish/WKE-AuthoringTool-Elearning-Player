import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_FAQS, TEACHER_PLATFORM_PATH } from "@/lib/marketing/teacher-platform";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

const title = "Online ESL Classroom & Teaching Tools for Tutors";
const description = "Teach small-group English online, create ESL activities, assign homework and manage classes. Free Teacher Beta supports one teacher and up to three students.";
export const metadata: Metadata = buildPublicMetadata({ title, description, pathname: TEACHER_PLATFORM_PATH });
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "English teaching platform", path: TEACHER_PLATFORM_PATH }];
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    buildBreadcrumbJsonLd(breadcrumbs),
    { "@type": "WebPage", "@id": SITE_URL + TEACHER_PLATFORM_PATH + "#webpage", url: SITE_URL + TEACHER_PLATFORM_PATH, name: title, description, inLanguage: "en", isPartOf: { "@id": SITE_URL + "/#website" }, mainEntity: { "@id": SITE_URL + "/#teaching-platform" } },
    { "@type": "WebApplication", "@id": SITE_URL + "/#teaching-platform", name: SITE_NAME, url: SITE_URL, description, applicationCategory: "EducationalApplication", operatingSystem: "Web browser", featureList: TEACHER_PLATFORM_FEATURES.map(feature => feature.title + ("scope" in feature ? " (" + feature.scope + ")" : "")), publisher: { "@id": SITE_URL + "/#organization" } },
  ],
};

export default function EnglishTeachingPlatformPage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <MarketingPageShell breadcrumbs={breadcrumbs}>
      <p className="text-sm font-bold uppercase tracking-wide text-violet-700">For primary English teachers and tutors</p>
      <h1>An online ESL classroom for teachers and independent tutors</h1>
      <p>Choose useful materials, teach a lesson, assign follow-up practice and review how your students respond. WeKnow English brings those jobs into a connected workflow so the activity you prepare has a purpose beyond a single game.</p>
      <p>Start small: one class, one learning objective and one activity. For a private tutor, that can mean a speaking lesson today and a short, related homework task before the next meeting.</p>
      <aside className="my-6 rounded-xl border border-teal-200 bg-teal-50 p-5">
        <h2 className="!mt-0">Try the workflow before you register</h2>
        <p>Open a public <Link href="/resources/around-town/directions-practice">map and directions activity</Link> without signing in, or browse <Link href="/resources/lesson-plans">free A1–A2 lesson plans</Link>. Then use the account tools when you are ready to save practice or teach your class.</p>
        <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_intro_beta", userRole: "teacher" }} className="inline-flex min-h-12 items-center rounded-xl bg-violet-700 px-5 py-3 font-bold !text-white">Start free Teacher Beta</TrackedMarketingLink>
      </aside>
      <nav aria-label="English teaching tools" className="my-6 rounded-2xl border border-violet-200 bg-violet-50 p-5">
        <p className="font-bold">Explore the teaching tools</p>
        <ul>{TEACHER_PLATFORM_FEATURES.map(feature => <li key={feature.id}><a href={"#" + feature.id}>{feature.title}</a></li>)}</ul>
      </nav>
      {TEACHER_PLATFORM_FEATURES.map(feature => <section key={feature.id} id={feature.id} className="scroll-mt-6 border-t border-violet-100 py-4">
        <h2>{feature.title}</h2>
        {"scope" in feature ? <p className="text-sm font-bold text-teal-800">{feature.scope}</p> : null}
        <p>{feature.detail}</p>
        <Link href={feature.href}>{feature.link} →</Link>
      </section>)}
      <section aria-labelledby="example-heading" className="my-6 rounded-2xl border border-teal-200 bg-teal-50 p-5">
        <h2 id="example-heading">One objective, from class to homework</h2>
        <p><strong>Example objective:</strong> students can name familiar animals and describe one feature using “It has…”</p>
        <ol>
          <li><strong>Prepare:</strong> choose familiar animals from the <Link href="/resources/animals">Animals teaching pack</Link> and select the words your learners need.</li>
          <li><strong>Teach:</strong> use pictures in class or in a live small-group lesson. Ask every learner to name an animal and describe it.</li>
          <li><strong>Assign:</strong> send short word-meaning or spelling practice to the class so students revisit the language between lessons.</li>
          <li><strong>Review:</strong> check responses alongside what you heard in class. Revisit confusing words, then ask learners to describe a different animal.</li>
        </ol>
        <p>Knowing a word in a game is one piece of evidence. Listening to students use it in a sentence helps you decide whether they can apply it.</p>
      </section>
      <section aria-labelledby="tutor-planning-heading">
        <h2 id="tutor-planning-heading">What to look for in an online classroom for language tutors</h2>
        <ul><li><strong>Before the lesson:</strong> can you prepare the same target language once and choose practice that fits the learner? Our <Link href="/articles/create-esl-vocabulary-activities">vocabulary activity guide</Link> shows the list-to-practice workflow.</li><li><strong>During the lesson:</strong> can you show the language clearly, hear each learner and give them time to respond? Try the <Link href="/teach-english-online">small-group lesson example</Link> as a starting point.</li><li><strong>After the lesson:</strong> can the class revisit the objective and can you look at their responses before teaching again?</li></ul>
        <p>A video call alone may be enough for conversation. The extra tools are useful when you need to connect preparation, live teaching and independent practice without losing the learning objective.</p>
      </section>
      <section aria-labelledby="beta-heading">
        <h2 id="beta-heading">Start with Teacher Beta</h2>
        <p>Create a teacher account, invite students with a class code, browse the WKE Library, build vocabulary practice and assign homework. For live teaching, the Beta room supports one teacher and up to three students.</p>
        <p>Automatic attendance tracking belongs to the main virtual classroom, separate from the Beta live room. Check the classroom options in your account when planning your lessons.</p>
        <TrackedMarketingLink href="/teacher/signup" event="teacher_signup_start" eventProps={{ cta: "platform_beta", userRole: "teacher" }} className="inline-flex min-h-12 items-center rounded-xl bg-violet-700 px-5 py-3 font-bold !text-white no-underline hover:bg-violet-800">Start with Teacher Beta →</TrackedMarketingLink>
        <p>Want to try the content first? <Link href="/resources/daily-routines#daily-routines-quiz">Play the free picture quiz</Link> or <Link href="/resources">browse the downloadable teaching packs</Link>.</p>
      </section>
      <section aria-labelledby="questions-heading">
        <h2 id="questions-heading">Questions teachers ask</h2>
        {TEACHER_PLATFORM_FAQS.map(faq => <details key={faq.question} className="border-t border-slate-200 py-4"><summary className="cursor-pointer font-bold">{faq.question}</summary><p>{faq.answer}</p></details>)}
      </section>
      <p>Built by <Link href="/about">Brady Myers, M.Ed.</Link>, an English teacher and curriculum designer.</p>
    </MarketingPageShell>
  </>;
}
