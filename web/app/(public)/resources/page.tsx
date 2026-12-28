import Link from "next/link";
import { Download, FileText, PencilLine } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { LessonPlanDownloadGate } from "@/components/marketing/LessonPlanDownloadGate";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { SEASONAL_HUB_PATH, WINTER_SCIENCE_PATH } from "@/lib/lesson-plans/seasonal-printables";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";

export const metadata = buildPublicMetadata({ title: "Free English Teaching Resources and Lesson Plans", description: "Get editable A1–A2 English lesson plans, ready-to-teach classroom packs and seasonal printables for primary learners. Find slides, worksheets and teacher notes.", pathname: "/resources" });

export default function ResourcesPage() {
  return <MarketingPageShell breadcrumbs={[{name:"Home",path:"/"},{name:"Resources",path:"/resources"}]}>
    <div className="rounded-3xl border border-teal-200 bg-teal-50 p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-teal-800"><Download size={18} aria-hidden="true" /> Ready for your next lesson</p>
      <h1 className="mt-4">Free English teaching resources</h1>
      <p>Choose a short classroom pack with cards and worksheets, or a longer lesson sequence you can adapt. Download editable PowerPoint slides, Word materials, printable PDFs and complete topic packs.</p>
      <div className="mt-5 flex flex-wrap gap-2 text-xs font-extrabold"><span className="rounded-full bg-white px-3 py-2">12 classroom packs</span><span className="rounded-full bg-white px-3 py-2">12 mini-series · 36 lessons</span><span className="rounded-full bg-white px-3 py-2">A1–A2 · PowerPoint, Word and PDF</span></div>
    </div>
    <div className="mt-7 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-slate-200 p-5"><FileText className="text-violet-700" aria-hidden="true" /><h2 className="!mt-3 !text-lg">Clear teaching steps</h2><p className="!text-sm">Each mini-series has three 50-minute online lessons with learning objectives, exit tickets, and a final student product.</p></div><div className="rounded-2xl border border-slate-200 p-5"><PencilLine className="text-teal-700" aria-hidden="true" /><h2 className="!mt-3 !text-lg">Make the plans yours</h2><p className="!text-sm">Edit the Word files to adjust the language, pace, and activities for your learners. Review materials before printing.</p></div></div>
    <aside className="mt-7 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:p-6">
      <p className="!my-0 text-xs font-extrabold uppercase tracking-wider text-indigo-800">Seasonal printables</p>
      <h2 className="!mb-2 !mt-2">Christmas and winter activities</h2>
      <p className="!mt-0">Print coloring pages, KS1 and KS2 English worksheets, maths or winter science. Choose Christmas activities or holiday-neutral lessons.</p>
      <nav aria-label="Seasonal teaching resources" className="flex flex-wrap gap-x-6">
        <Link href={WINTER_SCIENCE_PATH} className="inline-flex min-h-11 items-center font-bold">Winter Science Lab: KS1 and KS2</Link>
        <Link href={SEASONAL_HUB_PATH} className="inline-flex min-h-11 items-center font-bold">Browse Christmas and winter printables</Link>
      </nav>
    </aside>
    <aside className="mt-7 rounded-2xl border border-teal-200 bg-teal-50 p-5">
      <h2 className="!mt-0">Plan three connected English lessons</h2>
      <p>Browse 12 editable A1 and A2 mini-series (36 lessons), with specific goals, learning checks and final student tasks. Read the plan before unlocking the free Word file.</p>
      <Link href="/resources/lesson-plans" className="font-bold">Browse all ESL lesson plans</Link>
    </aside>
    <nav aria-label="Choose a classroom pack" className="mt-8">
      <h2>Choose a classroom pack</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{TEACHER_COMPANIONS.map(pack => <Link key={pack.slug} href={`/resources/${pack.slug}`} className="rounded-xl border border-slate-200 bg-white p-4 !no-underline"><span className="text-xs font-bold text-teal-800">{pack.cefr ?? "A1"}</span><span className="mt-1 block font-bold">{pack.title}</span><span className="mt-2 block text-sm text-slate-600">{pack.skillTarget}</span></Link>)}</div>
    </nav>
    <aside className="mt-7 rounded-2xl border border-teal-200 bg-teal-50 p-5 sm:p-6">
      <h2 className="!mt-0">Free A1 English easy readers</h2>
      <p>Read illustrated stories with vocabulary, read-aloud support and comprehension checks. No account needed for these two public readers.</p>
      <ul className="space-y-2">
        <li><Link href="/easy-readers/the-new-student">The New Student</Link> — starting school and making friends.</li>
        <li><Link href="/easy-readers/where-is-milo">Where Is Milo?</Link> — an illustrated mystery for beginner English learners.</li>
      </ul>
    </aside>
    <AdultContactForm purpose="teacher_beta" placement="resources" />
    <LessonPlanDownloadGate sourcePage="/resources" catalog="mini-series" />
    <aside className="mt-8 rounded-2xl border border-violet-200 bg-violet-50 p-6"><h2 className="!mt-0">Need a quick classroom idea?</h2><p>Try a game from our no-prep and low-prep collection, or explore more teaching articles.</p><Link href="/articles/no-prep-english-games">Find a classroom game →</Link><span className="mx-3">·</span><Link href="/articles">Browse articles</Link></aside>
    <div className="mt-8"><h2>Bring the practice into your class</h2><p>Choose a related activity in the WKE Library, invite students, and assign practice through Teacher Beta. See how these resources connect to <Link href="/english-teaching-platform">live teaching, activity creation and class management</Link>.</p><Link href="/teacher/signup">Explore teacher Beta →</Link></div>
  </MarketingPageShell>;
}
