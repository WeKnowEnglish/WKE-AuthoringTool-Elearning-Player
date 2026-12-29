import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ResourceMarkdown } from "@/components/resources/ResourceMarkdown";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacher, getTeacherAccessStatus, mustChangePassword, TEACHER_SET_PASSWORD_PATH } from "@/lib/auth/roles";
import { teacherSignInHref } from "@/lib/auth/teacher-return-path";
import { TEACHER_TRAINING_MODULES, TEACHER_TRAINING_PATH } from "@/lib/marketing/teacher-training";
import { loadPrivateTrainingModule, splitModuleSections } from "@/lib/marketing/teacher-training-private.server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Teacher Learning Portal", robots: { index: false, follow: false } };

export default async function PrivateTeacherTrainingPage({ params }: {params: Promise<{module: string}>}) {
  const { module } = await params;
  if (!/^(?:[2-9]|10)$/.test(module)) notFound();
  const number = Number(module);
  const path = `/teacher/training/${number}`;
  // Check independently of the layout: no filesystem or private content access before authorization.
  const { user } = await getRequestAuth();
  if (!user) redirect(teacherSignInHref(path));
  if (!isTeacher(user)) {
    const status = getTeacherAccessStatus(user);
    redirect(`/login?portal=teacher&error=${status === "approved" ? "not_teacher" : `teacher_${status}`}`);
  }
  if (mustChangePassword(user)) redirect(TEACHER_SET_PASSWORD_PATH);
  const catalogModule = TEACHER_TRAINING_MODULES.find(item => item.number === number);
  if (!catalogModule) notFound();
  const data = await loadPrivateTrainingModule(number);
  const sections = data ? splitModuleSections(data.content) : [];
  const previous = TEACHER_TRAINING_MODULES[number-2];
  const next = TEACHER_TRAINING_MODULES[number];
  return <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 sm:px-6">
    <Link href={TEACHER_TRAINING_PATH} className="text-sm font-semibold underline">← All modules</Link>
    <header className="rounded-2xl border border-current/20 bg-white/70 p-5 text-slate-900">
      <p className="text-sm font-semibold">Teacher Learning Portal · Module {number} of 10 · {catalogModule.minutes} min</p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{catalogModule.title}</h1>
      <p className="mt-3">{catalogModule.summary}</p>
      <p className="mt-2 text-sm">Free professional development · Self-paced · Not accredited</p>
    </header>
    {!data ? <section className="rounded-xl border border-current/20 p-5" role="status"><h2 className="text-xl font-bold">Module content is not available yet</h2><p className="mt-2">Please return to the course index and try again later. Module 1 remains available.</p></section> : <>
      <nav aria-label="Module sections" className="rounded-xl border border-current/20 p-4"><h2 className="font-bold">Jump to a section</h2>
        <ol className="mt-2 grid gap-2 sm:grid-cols-2">{sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="inline-flex min-h-11 items-center underline">{section.title}</a></li>)}</ol>
      </nav>
      {sections.map(section => <section key={section.id} id={section.id} className="scroll-mt-5 rounded-xl border border-current/20 bg-white/80 p-4 text-slate-900 sm:p-6">
        <h2 className="mb-4 text-xl font-bold">{section.title}</h2>
        <div className="prose prose-slate max-w-none break-words"><ResourceMarkdown markdown={section.markdown} /></div>
      </section>)}
      <details className="rounded-xl border border-current/20 bg-white/80 p-4 text-slate-900">
        <summary className="min-h-11 cursor-pointer font-bold">Reveal answer guide and outcome rubric</summary>
        <div className="prose prose-slate max-w-none break-words"><ResourceMarkdown markdown={data.answerGuide} /></div>
      </details>
      <section className="rounded-xl border border-current/20 bg-white/80 p-4 text-slate-900">
        <h2 className="text-xl font-bold">{number === 10 ? "Finish the beginner course" : "Continue learning"}</h2>
        <div className="prose prose-slate max-w-none break-words"><ResourceMarkdown markdown={data.next} /></div>
        <p className="mt-2 text-sm">Keep your portfolio locally. This release does not save or submit assignment work online.</p>
      </section>
    </>}
    <nav aria-label="Module navigation" className="flex flex-wrap justify-between gap-3">
      {previous?.href && <Link href={previous.href} prefetch={false} className="min-h-11 font-semibold underline">← Module {previous.number}</Link>}
      {next?.href && <Link href={next.href} prefetch={false} className="min-h-11 font-semibold underline">Module {next.number} →</Link>}
    </nav>
  </main>;
}
