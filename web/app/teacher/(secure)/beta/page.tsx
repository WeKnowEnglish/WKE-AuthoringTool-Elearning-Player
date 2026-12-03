import Link from "next/link";
import { TEACHER_BETA_LINKS } from "@/lib/teacher-access/beta-navigation";

export default function TeacherBetaPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 py-6">
      <header className="rounded-2xl border border-teal-200 bg-teal-50 p-6">
        <p className="text-sm font-semibold text-teal-800">We Know English · Teacher beta</p>
        <h1 className="mt-2 text-2xl font-bold text-neutral-950">Prepare your first lesson</h1>
        <p className="mt-3 max-w-2xl text-neutral-700">Pick one learning objective, try a ready-made activity, and see how your students respond. Your classes and saved activities stay in your account.</p>
        <a href="#first-lesson-guide" className="mt-4 inline-block rounded-lg bg-teal-800 px-4 py-3 font-semibold text-white">Open the first-lesson guide</a>
      </header>
      <section aria-label="Teacher beta workspace" className="grid gap-4 sm:grid-cols-2">
        {TEACHER_BETA_LINKS.slice(1).map((item) => (
          <Link key={item.label} href={item.href} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm hover:border-teal-700">
            <h2 className="text-lg font-bold text-neutral-950">{item.label}</h2>
            <p className="mt-2 text-sm text-neutral-700">{item.description}</p>
          </Link>
        ))}
      </section>
      <section aria-label="Try the beta and get help" className="grid gap-4 sm:grid-cols-2">
        <Link href="/teacher/beta/sample-class" className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-bold">Try a sample class</h2>
          <p className="mt-2 text-sm">Preview an activity, assign it to fictional learners, and use sample results to plan the next teaching step.</p>
        </Link>
        <Link href="/teacher/beta/feedback" className="rounded-xl border bg-white p-5">
          <h2 className="font-bold">Get help or share feedback</h2>
          <p className="mt-2 text-sm">Send feedback to the WKE support inbox and follow the conversation.</p>
        </Link>
      </section>
      <section id="first-lesson-guide" className="scroll-mt-6 rounded-xl border bg-white p-5">
        <h2 className="font-bold text-neutral-950">A useful first trial</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-neutral-700">
          <li>Choose an activity for your learners’ level and identify what they should learn.</li>
          <li>Preview the activity from your bank before assigning it.</li>
          <li>Create a class and share its student join code.</li>
          <li>Assign one short activity, then open the class to review student work and plan the next practice.</li>
        </ol>
        <p className="mt-4 text-sm text-neutral-700">Need help or have beta feedback? <Link href="/teacher/messages" className="font-semibold text-teal-800 underline">Open your inbox</Link> to contact the WKE team.</p>
      </section>
    </main>
  );
}
