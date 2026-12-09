import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, Users } from "lucide-react";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";
import type { BetaRecentHomework } from "@/lib/data/teacher-beta-home";

const action =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800";

export function BetaTeachingDesk({
  classes,
  homework,
  hasAssignedWork,
  workFailed,
}: {
  classes: TeacherClassSummary[];
  homework: BetaRecentHomework[];
  hasAssignedWork: boolean | null;
  workFailed: boolean;
}) {
  const active = classes.filter((row) => !row.archived_at);
  const hasStudents = active.some((row) => row.enrollmentCount > 0);
  const hasAssignment = hasAssignedWork;
  const steps = [
    {
      title: "Set up your class",
      done: active.length > 0,
      href: "/teacher/classes/new",
      detail: "Give it a name. You can invite students later.",
    },
    {
      title: "Choose and assign an activity",
      done: hasAssignment,
      href: "/teacher/activity-builder/library",
      detail: "Preview ready-made material, then choose your class.",
    },
    {
      title: "Invite your students",
      done: hasStudents,
      href: active[0]
        ? `/teacher/classes/${active[0].id}?tab=students`
        : "/teacher/classes/new",
      detail: "Open your class and share its join code.",
    },
  ];
  const next = steps.find((step) => !step.done) ?? steps[1];
  const nextLabel =
    next === steps[0]
      ? "Create class"
      : next === steps[1]
        ? "Find an activity"
        : "Invite students";
  return (
    <>
      {!active.length || !hasStudents || (!hasAssignment && !workFailed) ? (
        <section
          aria-labelledby="first-lesson-heading"
          className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4 sm:p-5"
        >
          <h2
            id="first-lesson-heading"
            className="text-lg font-bold text-stone-900"
          >
            Next: {next.title.toLowerCase()}
          </h2>
          <p className="mt-1 text-sm text-stone-600">{next.detail}</p>
          <Link href={next.href} className={`${action} mt-3`}>
            {nextLabel}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <details className="mt-4 border-t border-violet-200 pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-violet-900">
              First lesson setup · {steps.filter((step) => step.done).length} of
              3 ready
            </summary>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-violet-100 bg-white p-3"
                >
                  <span className="text-xs font-bold text-violet-700">
                    {index === 1 && hasAssignment === null
                      ? "Status unavailable"
                      : step.done
                        ? "Ready"
                        : `Step ${index + 1}`}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-stone-900">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    {step.detail}
                  </p>
                  {!step.done ? (
                    <Link
                      href={step.href}
                      className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-violet-700"
                    >
                      {index === 0
                        ? "Create class"
                        : index === 1
                          ? "Find an activity"
                          : "Open class"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
          </details>
        </section>
      ) : null}
      <section aria-labelledby="your-classes-heading">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="your-classes-heading"
            className="text-lg font-bold text-stone-900"
          >
            Your classes
          </h2>
          <Link
            href="/teacher/classes"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-700"
          >
            All classes
          </Link>
        </div>
        {active.length ? (
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {active.slice(0, 4).map((row) => (
              <li
                key={row.id}
                className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <Link
                  href={`/teacher/classes/${row.id}?tab=students`}
                  className="flex min-h-11 items-center gap-2 text-base font-semibold text-stone-900"
                >
                  <Users
                    aria-hidden
                    className="h-5 w-5 shrink-0 text-violet-600"
                  />
                  <span className="break-words">{row.title}</span>
                </Link>
                <p className="mt-1 text-sm text-stone-600">
                  {row.enrollmentCount}{" "}
                  {row.enrollmentCount === 1 ? "student" : "students"} · Join
                  code{" "}
                  <span className="font-mono font-semibold tracking-wider">
                    {row.join_code}
                  </span>
                </p>
                <Link
                  href={`/teacher/classes/${row.id}?tab=students`}
                  className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-violet-700"
                >
                  {row.enrollmentCount
                    ? "Students & results"
                    : "Invite students"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 rounded-xl border border-dashed border-stone-300 p-4 text-sm text-stone-600">
            Your classes will appear here. Students can join after you have
            prepared their first activity.
          </p>
        )}
      </section>
      <section aria-labelledby="recent-work-heading">
        <h2
          id="recent-work-heading"
          className="text-lg font-bold text-stone-900"
        >
          Recent assignments
        </h2>
        {workFailed ? (
          <p
            role="status"
            className="mt-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
          >
            Recent assignments could not be loaded.{" "}
            <Link href="/teacher/classes" className="font-semibold underline">
              Open your classes to check work.
            </Link>
          </p>
        ) : homework.length ? (
          <ul className="mt-3 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white px-4">
            {homework.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-stone-900">
                    {row.title}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    {active.find((c) => c.id === row.classId)?.title} ·{" "}
                    {row.status === "draft"
                      ? "Draft — not assigned"
                      : `${row.responses} ${row.responses === 1 ? "completion" : "completions"}${row.status === "closed" ? " · Closed" : ""}`}
                  </p>
                </div>
                <Link
                  href={`/teacher/classes/${row.classId}?tab=students`}
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-violet-700"
                >
                  <ClipboardCheck aria-hidden className="h-4 w-4" />
                  {row.status === "draft" ? "Finish assigning" : "Review work"}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 rounded-2xl border border-stone-200 bg-white p-4">
            <BookOpen aria-hidden className="h-5 w-5 text-violet-600" />
            <p className="mt-2 text-sm text-stone-600">
              Start with one short activity. Preview the questions and feedback
              before assigning it.
            </p>
            <Link
              href="/teacher/activity-builder/library"
              className={`${action} mt-3`}
            >
              Find your first activity
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
