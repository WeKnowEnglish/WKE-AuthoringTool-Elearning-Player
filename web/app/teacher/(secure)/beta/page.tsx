import Link from "next/link";
import { TeacherTaskLinks } from "@/components/teacher/beta/TeacherTaskLinks";

export default function TeacherBetaPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 py-5 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Start here
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Choose an activity, assign it, then review your students’ work.
          </p>
        </div>
        <Link
          href="/teacher/beta/create"
          className="inline-flex min-h-10 items-center rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
        >
          Create activity
        </Link>
      </header>
      <TeacherTaskLinks
        items={[
          {
            href: "/teacher/beta/live",
            title: "Teach live",
            description: "Start a live lesson with up to three students.",
            icon: "live",
          },
          {
            href: "/teacher/activity-builder/library",
            title: "Find teaching material",
            description: "Search the library and preview an activity.",
            icon: "library",
          },
          {
            href: "/teacher/activities",
            title: "Open my activities",
            description: "Preview saved work and assign it to a class.",
            icon: "activities",
          },
          {
            href: "/teacher/classes",
            title: "Manage my classes",
            description:
              "Share a join code, check homework and review results.",
            icon: "classes",
          },
        ]}
      />
      <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-stone-900">First time?</h2>
        <p className="mt-1 text-sm text-stone-600">
          Practise the teaching flow with fictional students.
        </p>
        <Link
          href="/teacher/beta/sample-class"
          className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-stone-200 px-3 text-sm font-semibold text-violet-700"
        >
          Try the sample class
        </Link>
      </section>
      <details
        id="first-lesson-guide"
        className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
      >
        <summary className="cursor-pointer text-sm font-semibold text-stone-800">
          First-lesson checklist
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-stone-600">
          <li>Choose one learning objective and a short activity.</li>
          <li>Preview it and check the answers.</li>
          <li>Create a class and share its join code.</li>
          <li>
            Assign the activity from My activities, then review results in
            Classes.
          </li>
        </ol>
      </details>
      <p className="text-sm text-stone-500">
        Need help?{" "}
        <Link
          href="/teacher/messages"
          className="font-semibold text-violet-700 underline"
        >
          Open your inbox
        </Link>{" "}
        or{" "}
        <Link
          href="/teacher/beta/feedback"
          className="font-semibold text-violet-700 underline"
        >
          send feedback
        </Link>
        .
      </p>
    </main>
  );
}
