import Link from "next/link";
import { TrainingPageShell } from "@/components/marketing/training/TrainingPageShell";
import { TrainingStartLink } from "@/components/marketing/training/TrainingStartLink";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { TEACHER_TRAINING_MODULES, TEACHER_TRAINING_PATH, TEACHER_TRAINING_STAGES } from "@/lib/marketing/teacher-training";

const title = "Free Online ESL Teacher Training: A Beginner Course";
const description = "Learn how to teach ESL online through a free, self-paced practical course. Start with a 70-minute guide and create your first learner-centered teaching activity.";
export const metadata = buildPublicMetadata({ title, description, pathname: TEACHER_TRAINING_PATH });
export const dynamic = "force-static";
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Teacher training", path: TEACHER_TRAINING_PATH }];
const stageNames = ["Understand the learner", "Design better lessons", "Put teaching into practice"];
const artifacts = ["10-minute activity plan", "Learner profile + diagnostic", "Aligned objectives", "Language-learning sequence", "Lesson timeline", "Reusable resource kit", "Classroom routine", "Feedback plan", "Four-lesson course map", "Teaching portfolio"];

export default function TeacherTrainingPage() {
  return <TrainingPageShell breadcrumbs={breadcrumbs}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(breadcrumbs)).replace(/</g, "\\u003c") }} />
    <section aria-labelledby="training-title" className="grid gap-5 overflow-hidden rounded-3xl border border-[#d2e2df] bg-[#eaf2f0] p-5 sm:p-8 lg:grid-cols-[1.5fr_1fr]">
      <div className="self-center">
        <p className="text-xs font-bold uppercase tracking-wider text-[#226784]">Teacher Learning Portal · Free beginner course</p>
        <h1 id="training-title" className="mt-3 text-3xl font-extrabold tracking-tight text-[#173d50] sm:text-5xl">How to teach ESL online</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[#385762] sm:text-lg">Learn by trying real teaching decisions, planning activities and building a portfolio you can put into practice.</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-[#254959]">
          {["Self-paced", "10 planned modules", "1 module available"].map(label => <span key={label} className="rounded-full border border-[#bed1ce] bg-white/80 px-3 py-1.5">{label}</span>)}
        </div>
        <TrainingStartLink />
        <p className="mt-3 text-sm leading-relaxed text-[#415b63]">Module 1 is open to everyone, with no account or paid software needed. The remaining modules are planned to be free for signed-in teachers as each is released.</p>
      </div>
      <aside className="min-w-0 rounded-2xl border border-[#d2e2df] bg-white/85 p-5 sm:p-6">
        <p className="text-sm font-bold text-[#3c5f6a]">Your first teaching challenge</p>
        <div className="mt-4 grid gap-3">
          {[
            ["01", "Discover", "Notice what helps students use English."],
            ["02", "Try it", "Choose what to do in a classroom scenario."],
            ["03", "Create", "Build a ten-minute activity and export it."],
          ].map(([n, label, copy]) => <div key={n} className="flex gap-3 rounded-xl bg-[#f6f8f6] p-3"><span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-content-center rounded-lg bg-[#dcebe5] font-bold text-[#345b51]">{n}</span><div><p className="font-bold text-[#213e4d]">{label}</p><p className="text-sm leading-snug text-[#4c6470]">{copy}</p></div></div>)}
        </div>
        <p className="mt-4 text-xs text-[#48606b]">Practical professional development, not an accredited qualification.</p>
      </aside>
    </section>
    <section aria-labelledby="pathway-heading" className="mt-8">
      <h2 id="pathway-heading" className="text-2xl font-extrabold tracking-tight">Your learning pathway</h2>
      <p className="mt-2 text-sm text-[#47616d]">Three stages. Build something useful after each module.</p>
      {TEACHER_TRAINING_STAGES.map(stage => <section key={stage.number} aria-labelledby={`stage-${stage.number}`} className="mt-7">
        <div className="mb-3 flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-content-center rounded-xl border border-[#d3e2dc] bg-[#e6efea] font-bold text-[#355b52]">{stage.number}</span><div><p className="text-xs font-bold uppercase tracking-wider text-[#526d68]">Stage {stage.number}</p><h3 id={`stage-${stage.number}`} className="text-lg font-bold">{stageNames[stage.number - 1]}</h3><p className="sr-only">{stage.title}</p></div></div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TEACHER_TRAINING_MODULES.filter(module => module.stage === stage.number).map(module => <li key={module.number} className={`min-w-0 rounded-2xl border p-4 ${module.href ? "border-[#9dc1ba] bg-white shadow-sm" : "border-[#dce3e2] bg-white/60"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-wider text-[#4d6973]">Module {String(module.number).padStart(2,"0")} · {module.minutes} min</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${module.href ? "bg-[#deeee3] text-[#315b43]" : "bg-[#e9eeef] text-[#53666d]"}`}>{module.href ? "Available" : "Coming soon"}</span></div>
            <h4 className="mt-2 text-base font-extrabold leading-snug">{module.href ? <Link href={module.href} className="text-[#216580] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#216580]">{module.title} <span aria-hidden="true">→</span></Link> : module.title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-[#506773]">{module.summary}</p>
            <p className="mt-3 border-t border-[#e1e9e6] pt-3 text-xs font-semibold text-[#49665d]">Create: {artifacts[module.number - 1]}</p>
          </li>)}
        </ol>
      </section>)}
    </section>
    <aside aria-labelledby="training-tools-heading" className="mt-9 flex flex-col gap-4 rounded-2xl border border-[#dfdfd6] bg-[#f1ece5] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 id="training-tools-heading" className="text-lg font-extrabold">Put your learning into practice</h2><p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#50616b]">Explore <Link href="/resources" className="font-semibold underline">free resources</Link> or the <Link href="/english-teaching-platform" className="font-semibold underline">online classroom</Link>. Free Teacher Beta supports one teacher with up to three students.</p></div>
      <Link href="/teacher/signup" className="inline-flex min-h-11 shrink-0 items-center font-bold text-[#216580] underline underline-offset-4">Start free Teacher Beta →</Link>
    </aside>
  </TrainingPageShell>;
}
