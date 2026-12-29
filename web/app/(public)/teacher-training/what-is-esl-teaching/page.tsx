import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { ResourceMarkdown } from "@/components/resources/ResourceMarkdown";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { MODULE_ONE_PATH, TEACHER_TRAINING_PATH } from "@/lib/marketing/teacher-training";
import { MODULE_ONE_ANSWER_GUIDE, MODULE_ONE_OUTCOMES, MODULE_ONE_SECTIONS } from "@/lib/marketing/teacher-training-module-one";

const title = "What Is ESL Teaching? A Beginner Online Teacher Guide";
const description = "Learn the difference between explaining English, supported practice and purposeful communication. Plan a 10-minute ESL activity and check your understanding.";
export const metadata = buildPublicMetadata({ title, description, pathname: MODULE_ONE_PATH });
export const dynamic = "force-static";
const breadcrumbs = [
  { name: "Home", path: "/" },
  { name: "Teacher training", path: TEACHER_TRAINING_PATH },
  { name: "Module 1: What is ESL teaching?", path: MODULE_ONE_PATH },
];
const structuredData = [
  buildBreadcrumbJsonLd(breadcrumbs),
  { "@context": "https://schema.org", "@type": "Article", headline: title, description, inLanguage: "en", author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL }, mainEntityOfPage: SITE_URL + MODULE_ONE_PATH },
];

export default function TeacherTrainingModuleOnePage() {
  return <MarketingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <section aria-labelledby="module-title" className="rounded-2xl border border-[#d8e0df] bg-[#eaf1ef] p-5 sm:p-7">
      <p className="!mt-0 text-xs font-bold uppercase tracking-wide text-[#205b78]">Teacher Learning Portal · Module 1 of 10</p>
      <h1 id="module-title" className="!mt-2">What is ESL teaching?</h1>
      <p>Move from explaining English to creating opportunities for learners to use English for a purpose.</p>
      <p className="!text-sm"><strong>70 minutes</strong> · Beginner · Self-paced · No account or software needed.</p>
      <h2 className="!mt-4 !text-lg">By the end, you can:</h2>
      <ul>{MODULE_ONE_OUTCOMES.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>
      <p className="!mb-0 !text-sm"><strong>Your portfolio piece:</strong> a ten-minute learner-centered activity, with a model, meaningful language use and a check.</p>
    </section>
    <nav aria-label="Module sections" className="mt-5 rounded-xl border border-[#d8e0df] bg-white p-4">
      <p className="!m-0 font-bold">Jump to a section</p>
      <ol className="!my-2 grid gap-1 sm:grid-cols-2">
        {MODULE_ONE_SECTIONS.map(section => <li key={section.id} className="!my-0"><a href={`#${section.id}`} className="inline-flex min-h-11 items-center !font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]">{section.title}</a></li>)}
      </ol>
    </nav>
    {MODULE_ONE_SECTIONS.map(section => (
      <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="mt-7 scroll-mt-5 border-t border-[#d8e0df] pt-4">
        <p className="!m-0 text-xs font-bold uppercase tracking-wide text-[#205b78]">Part {section.number} · {section.minutes} min</p>
        <h2 id={`${section.id}-heading`} className="!mt-2">{section.title}</h2>
        <ResourceMarkdown markdown={section.markdown} />
        {section.id === "check" ? <details className="mt-3 rounded-xl border border-[#b8cbd0] bg-[#f1f5f4] px-4 pb-2">
          <summary className="min-h-11 cursor-pointer py-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]">Reveal answer guide</summary>
          <ResourceMarkdown markdown={MODULE_ONE_ANSWER_GUIDE} />
        </details> : null}
      </section>
    ))}
    <aside aria-labelledby="module-next-heading" className="mt-7 rounded-xl border border-[#d8e0df] bg-[#f1ece5] p-5">
      <h2 id="module-next-heading" className="!mt-0 !text-xl">Keep practising</h2>
      <p>Continue with <Link prefetch={false} href="/teacher/training/2">Module 2: Know your learners and find their starting point</Link> (free teacher sign-in required). Keep your A01 plan and one question about how you would adapt it for a different learner.</p>
      <Link href={TEACHER_TRAINING_PATH} className="inline-flex min-h-11 items-center font-bold">← Back to all modules</Link>
      <p>Want to try your plan in an online classroom? Explore <Link href="/english-teaching-platform">WeKnow English tools</Link> or <Link href="/teacher/signup">start free Teacher Beta</Link> when you are ready (one teacher, up to three students).</p>
    </aside>
  </MarketingPageShell>;
}
