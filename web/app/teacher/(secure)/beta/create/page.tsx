import Link from "next/link";
import { TEACHER_BETA_CREATE_LINKS } from "@/lib/teacher-access/beta-navigation";

export default function TeacherBetaCreatePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-5 py-6">
      <header>
        <p className="text-sm font-semibold text-teal-800">Teacher beta</p>
        <h1 className="mt-2 text-2xl font-bold">What would you like to create?</h1>
        <p className="mt-2 text-sm">Start with one learning objective. Keep the first activity short so you can check understanding and give feedback.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        {TEACHER_BETA_CREATE_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-xl border bg-white p-5 shadow-sm hover:border-teal-700">
            <h2 className="font-bold text-neutral-950">{item.label}</h2>
            <p className="mt-2 text-sm text-neutral-700">{item.description}</p>
          </Link>
        ))}
      </div>
      <p className="text-sm">Prefer a ready-made starter? <Link href="/teacher/activity-builder/library" className="font-semibold underline">Browse the WKE Library</Link>.</p>
    </main>
  );
}
