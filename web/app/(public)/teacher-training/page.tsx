import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { MODULE_ONE_PATH, TEACHER_TRAINING_MODULES, TEACHER_TRAINING_PATH, TEACHER_TRAINING_STAGES } from "@/lib/marketing/teacher-training";

const title = "Free Online ESL Teacher Training: A Beginner Course";
const description = "Learn how to teach ESL online through a free, self-paced practical course. Start with a 70-minute guide and create your first learner-centered teaching activity.";
export const metadata = buildPublicMetadata({ title, description, pathname: TEACHER_TRAINING_PATH });
export const dynamic = "force-static";
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Teacher training", path: TEACHER_TRAINING_PATH }];

export default function TeacherTrainingPage() {
  return <MarketingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(breadcrumbs)).replace(/</g, "\\u003c") }} />
    <section aria-labelledby="training-title" className="rounded-2xl border border-[#d8e0df] bg-[#eaf1ef] p-5 sm:p-7">
      <p className="!mt-0 text-xs font-bold uppercase tracking-wide text-[#205b78]">Teacher Learning Portal · Free beginner course</p>
      <h1 id="training-title" className="!mt-2">How to teach ESL online</h1>
      <p>Build the confidence and practical skills to teach meaningful online English lessons. Start with real examples, then create teaching materials and plans you can use.</p>
      <div className="not-prose mt-4 flex flex-wrap gap-2 text-xs font-bold text-[#17354a]">
        <span className="rounded-full border border-[#b8cbd0] bg-white px-3 py-1.5">Self-paced</span>
        <span className="rounded-full border border-[#b8cbd0] bg-white px-3 py-1.5">10 modules</span>
        <span className="rounded-full border border-[#b8cbd0] bg-white px-3 py-1.5">Module 1 open to everyone</span>
      </div>
      <Link href={MODULE_ONE_PATH} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#226784] px-5 py-3 font-bold !text-white !no-underline hover:bg-[#19536c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]">Start Module 1 →</Link>
      <p className="!mb-0 !mt-3 !text-sm">Module 1 is open to everyone, with no class, paid software, or account needed. Modules 2–10 require a free teacher account. Study each module when its content is available. This is professional development, not an accredited qualification.</p>
    </section>

    <section aria-labelledby="pathway-heading" className="mt-8">
      <h2 id="pathway-heading">Your learning pathway</h2>
      <p>Read a guide, see a classroom example, try a task, then reflect and build your own teaching portfolio. Sign in to open the teacher-only modules.</p>
      {TEACHER_TRAINING_STAGES.map(stage => (
        <section key={stage.number} aria-labelledby={`stage-${stage.number}`} className="mt-6">
          <h3 id={`stage-${stage.number}`} className="!text-lg">Stage {stage.number} · {stage.title}</h3>
          <ol className="not-prose !mt-2 !list-none !pl-0 space-y-2">
            {TEACHER_TRAINING_MODULES.filter(module => module.stage === stage.number).map(module => (
              <li key={module.number} className="rounded-xl border border-[#d8e0df] bg-white p-3 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="!m-0 text-xs font-bold uppercase tracking-wide text-[#205b78]">Module {module.number} · {module.minutes} min</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${module.href ? "bg-[#e0eee5] text-[#244b38]" : "bg-slate-100 text-slate-600"}`}>{module.number === 1 ? "Open to everyone" : "Teacher sign-in required"}</span>
                </div>
                <h4 className="mt-1 text-base font-extrabold text-[#17354a]">{module.href ? <Link href={module.href} prefetch={false} className="!text-[#205b78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]">{module.title} →</Link> : module.title}</h4>
                <p className="!mb-0 !mt-1 !text-sm text-[#526876]">{module.summary}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>

    <aside aria-labelledby="training-tools-heading" className="mt-7 rounded-xl border border-[#d8e0df] bg-[#f1ece5] p-5">
      <h2 id="training-tools-heading" className="!mt-0 !text-xl">Put your learning into practice</h2>
      <p>Use the examples with any suitable tools. Explore <Link href="/resources">free teaching resources</Link> or see the <Link href="/english-teaching-platform">WeKnow English online classroom</Link>.</p>
      <Link href="/teacher/signup" className="inline-flex min-h-11 items-center gap-2 font-extrabold">Start free Teacher Beta →</Link>
      <p className="!mb-0 !text-sm">Free Teacher Beta supports one teacher with up to three students.</p>
    </aside>
  </MarketingPageShell>;
}
