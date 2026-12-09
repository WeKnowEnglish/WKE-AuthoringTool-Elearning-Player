import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacher } from "@/lib/auth/roles";
import { listAvailableWkeLibraryItems } from "@/lib/actions/wke-library";
import { createResourceDownloadToken } from "@/lib/lesson-plans/download-token";
import {
  selectFirstLessonActivities,
  FIRST_LESSON_PATH,
} from "@/lib/teacher-access/first-lesson";
import type { WkeLibraryItemSummary } from "@/lib/wke-library/types";

const button =
  "inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800";

function ActivityLink({
  item,
  children,
}: {
  item?: WkeLibraryItemSummary;
  children: string;
}) {
  return item ? (
    <Link
      href={`/teacher/activity-builder/library/${item.id}?from=first-lesson`}
      className={`${button} mt-3`}
    >
      {children}
      <ArrowRight aria-hidden className="h-4 w-4" />
    </Link>
  ) : (
    <p className="mt-3 text-sm text-stone-600">
      This activity is not available right now.{" "}
      <Link
        href="/teacher/activity-builder/library?collection=routines"
        className="font-semibold text-violet-700 underline"
      >
        Check the routines collection
      </Link>
      .
    </p>
  );
}

export default async function FirstBetaLessonPage() {
  const { user } = await getRequestAuth();
  if (!user || !isTeacher(user))
    redirect(
      `/login?portal=teacher&next=${encodeURIComponent(FIRST_LESSON_PATH)}`,
    );
  const catalog = await listAvailableWkeLibraryItems({ limit: 200 }).then(
    (items) => ({ items, failed: false }),
    () => ({ items: [], failed: true }),
  );
  const activities = selectFirstLessonActivities(catalog.items);
  let token: string | null = null;
  try {
    if (user.email) token = createResourceDownloadToken(user.email);
  } catch {
    /* Keep teaching available if the download service is unavailable. */
  }
  const download = (resource: string) =>
    token
      ? `/api/resources/mini-series/download?${new URLSearchParams({ resource, token })}`
      : "/resources#teacher-lesson-plans";

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 py-5 sm:py-7">
      <Link
        href="/teacher/beta"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-violet-700"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Your teaching desk
      </Link>
      <header className="rounded-2xl border border-violet-200 bg-violet-50/60 p-5">
        <p className="text-xs font-bold text-violet-800">
          A1 · Primary · 15-minute starter
        </p>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">
          Teach morning routines
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          Help students connect eight familiar routines to pictures, then talk
          about their own morning. Use the same material in an online lesson or
          in your classroom.
        </p>
        <p className="mt-3 rounded-xl bg-white p-3 text-sm text-stone-700">
          <strong>Look for:</strong> each learner names four pictured routines
          without reading and says two sentences beginning “I…”. Give more
          modelling and time when the language is new.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ActivityLink item={activities.check}>Preview & assign</ActivityLink>
          <a href={download("lesson:a1-morning-routines")} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-violet-800 underline">
            <Download aria-hidden className="h-4 w-4" />
            {token ? "Download lesson plan" : "Open free lesson plans"}
          </a>
        </div>
      </header>
      {catalog.failed ? (
        <p
          role="status"
          className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
        >
          Library activities could not be loaded. The teaching guide is still
          here.{" "}
          <Link href={FIRST_LESSON_PATH} className="font-semibold underline">
            Try loading them again
          </Link>
          .
        </p>
      ) : null}
      {activities.audioUnderReview ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          These are Beta pilot activities. Recordings are still being reviewed.
          This starter uses picture practice; preview any audio before using it
          in class.
        </p>
      ) : null}
      <ol className="space-y-4">
        <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-bold text-violet-700">
            1 · CONNECT · 2 MIN
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">
            Start with their morning
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Ask “What do you do in the morning?” Model one short answer, such as
            “I brush my teeth.” Let students use a gesture first, then help them
            say the phrase.
          </p>
        </li>
        <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-bold text-violet-700">
            2 · MODEL & RECALL · 4 MIN
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">
            Learn the routines with pictures
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Preview the flashcards. Model the eight routines, then show the
            pictures again and invite students to name them before revealing the
            words. Revisit the ones they need help with.
          </p>
          <ActivityLink item={activities.learn}>
            Open the flashcards
          </ActivityLink>
        </li>
        <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-bold text-violet-700">
            3 · RETRIEVE & SPEAK · 4 MIN
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">
            Play Classroom Classes
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Secretly choose three to five routines from the cards. Students or
            teams take turns guessing your list, using “I…” sentences. A correct
            guess earns one point; a repeated guess earns no additional point.
            Keep the sentence model visible for learners who need it.
          </p>
          <Link
            href="/articles/no-prep-english-games#game-1"
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-violet-700 underline"
          >
            Read the full game instructions
          </Link>
        </li>
        <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-bold text-violet-700">
            4 · PRACTISE · 3 MIN
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">
            Preview and assign the picture check
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Check the questions and feedback first. Use Assign to class when
            ready. If you have not created a class yet, the preview will guide
            you through setup and bring you back to this activity.
          </p>
          <ActivityLink item={activities.check}>
            Preview the picture check
          </ActivityLink>
        </li>
        <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-bold text-violet-700">
            5 · CHECK & RESPOND · 2 MIN
          </p>
          <h2 className="mt-1 text-lg font-bold text-stone-900">
            Listen to an exit response
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Ask each learner to name four pictures and say two sentences about
            their morning. Model and repeat any difficult phrase together. In a
            larger class, collect a quick individual response during the next
            lesson.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            The teaching desk shows who finished the online practice. Completion
            does not establish speaking mastery; use what you hear to decide
            what needs another example.
          </p>
          <Link
            href="/teacher/classes"
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-violet-700 underline"
          >
            Open classes and review completion
          </Link>
        </li>
      </ol>
      <section
        className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
        aria-labelledby="extend-lesson-heading"
      >
        <h2
          id="extend-lesson-heading"
          className="text-lg font-bold text-stone-900"
        >
          Need a longer lesson?
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          The existing Morning Routines mini-series includes three 50-minute
          lessons. Download the editable Word plan, or both mini-series in the
          Daily Routines topic pack.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href={download("lesson:a1-morning-routines")} className={button}>
            <Download aria-hidden className="h-4 w-4" />
            {token
              ? "Download morning-routines plan"
              : "Open free lesson plans"}
          </a>
          {token ? (
            <a
              href={download("pack:a1-routines")}
              className="inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-violet-700"
            >
              Download Daily Routines pack
            </a>
          ) : null}
        </div>
        {!token ? (
          <p className="mt-2 text-sm text-amber-900">
            Direct downloads could not be prepared. Try the resources page or
            ask for help in your inbox.
          </p>
        ) : null}
        <p className="mt-4 text-sm text-stone-600">
          For additional sentence practice:
        </p>
        <ActivityLink item={activities.extend}>
          Preview sentence practice
        </ActivityLink>
      </section>
      <Link
        href="/teacher/messages"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-violet-700 underline"
      >
        Ask WeKnow English for help
      </Link>
    </main>
  );
}
