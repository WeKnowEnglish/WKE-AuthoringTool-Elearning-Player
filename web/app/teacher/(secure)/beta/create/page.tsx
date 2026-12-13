import Link from "next/link";
import { TeacherTaskLinks } from "@/components/teacher/beta/TeacherTaskLinks";

export default function TeacherBetaCreatePage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 py-5 sm:py-7">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Create activity
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Choose the type of practice your students need.
        </p>
      </header>
      <TeacherTaskLinks
        items={[
          {
            href: "/teacher/activity-builder/vocabulary-lists",
            title: "Vocabulary activity",
            description: "Add words and pictures, then build practice.",
            icon: "vocabulary",
          },
          {
            href: "/teacher/beta/create/quiz",
            title: "Quick quiz",
            description: "Check understanding with up to ten questions.",
            icon: "quiz",
          },
          {
            href: "/teacher/activity-builder/tracks",
            title: "Lesson track",
            description: "Put existing activities into a teaching sequence.",
            icon: "track",
          },
        ]}
      />
      <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
        <Link
          href="/teacher/activity-builder/library"
          className="font-semibold text-violet-700 underline"
        >
          Browse the library
        </Link>
        <Link
          href="/teacher/activities"
          className="font-semibold text-stone-600 underline"
        >
          Open my saved activities
        </Link>
      </div>
    </main>
  );
}
