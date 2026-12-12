import Link from "next/link";
import { Suspense } from "react";
import { TeacherTaskLinks } from "@/components/teacher/beta/TeacherTaskLinks";
import { BetaTeachingDesk } from "@/components/teacher/beta/BetaTeachingDesk";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import { loadBetaTeachingWork } from "@/lib/data/teacher-beta-home";

async function TeachingDeskData() {
  const classResult = await listTeacherClasses().then(
    (classes) => ({ classes, failed: false }),
    () => ({ classes: [], failed: true }),
  );
  const work = classResult.failed
    ? { items: [], hasAssignedWork: null, failed: true }
    : await loadBetaTeachingWork(
        classResult.classes
          .filter((row) => !row.archived_at)
          .map((row) => row.id),
      ).then(
        (work) => ({ ...work, failed: false }),
        () => ({ items: [], hasAssignedWork: null, failed: true }),
      );
  return classResult.failed ? (
    <p
      role="status"
      className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
    >
      Your classes could not be loaded.{" "}
      <Link href="/teacher/beta" className="font-semibold underline">
        Try again
      </Link>{" "}
      or{" "}
      <Link href="/teacher/classes" className="font-semibold underline">
        open Classes
      </Link>
      .
    </p>
  ) : (
    <BetaTeachingDesk
      classes={classResult.classes}
      homework={work.items}
      hasAssignedWork={work.hasAssignedWork}
      workFailed={work.failed}
    />
  );
}

export default function TeacherBetaPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 py-5 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Your teaching desk
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Prepare your next lesson and pick up where your students left off.
          </p>
        </div>
        <Link
          href="/teacher/activity-builder/library"
          className="inline-flex min-h-10 items-center rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
        >
          Find an activity
        </Link>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
        <div>
          <h2 className="text-base font-bold text-stone-900">
            Need a ready-made lesson?
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Morning routines · A1 · Pictures, a classroom game and an editable
            plan.
          </p>
        </div>
        <Link
          href="/teacher/beta/first-lesson"
          className="inline-flex min-h-11 items-center rounded-xl border border-violet-200 px-4 text-sm font-semibold text-violet-700"
        >
          Prepare this lesson
        </Link>
      </section>
      <Suspense
        fallback={
          <section
            aria-busy="true"
            className="min-h-40 rounded-2xl border border-stone-200 bg-white p-5"
          >
            <p role="status" className="text-sm text-stone-600">
              Loading your classes and recent work…
            </p>
          </section>
        }
      >
        <TeachingDeskData />
      </Suspense>
      <h2 className="text-lg font-bold text-stone-900">Teaching tools</h2>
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
        <h2 className="text-sm font-semibold text-stone-900">
          Away from the screen?
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Use the free editable lesson plans or try a classroom game alongside
          your online activities.
        </p>
        <div className="mt-2 flex flex-wrap gap-x-5">
          <Link
            href="/resources#teacher-lesson-plans"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-700 underline"
          >
            Download lesson plans
          </Link>
          <Link
            href="/articles/no-prep-english-games"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-700 underline"
          >
            11 classroom games
          </Link>
        </div>
      </section>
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
