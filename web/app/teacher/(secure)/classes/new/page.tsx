import { vocabularyReturnPath } from "@/lib/teacher-access/vocabulary-return";
import Link from "next/link";
import { createTeacherClass } from "@/lib/actions/teacher-classes";
import { TEACHER_CLASS_KIND_LABELS } from "@/lib/class-schedule/class-kind";
import { CreateClassSubmitButton } from "@/components/teacher/classes/CreateClassSubmitButton";
import { libraryJourneyItem } from "@/lib/teacher-access/library-class-journey";

type Props = {
  searchParams?: Promise<{ error?: string; libraryItem?: string; from?: string; returnTo?: string }>;
};

function errorMessage(code: string | undefined): string | null {
  switch (code) {
    case "missing_title":
      return "Enter a class title.";
    case "create_failed":
      return "Could not create the class. Please try again, or contact support if the problem continues.";
    default:
      return null;
  }
}

export default async function NewTeacherClassPage({ searchParams }: Props) {
  const params = (await searchParams) ?? {};
  const error = errorMessage(params.error);
  const returnTo = vocabularyReturnPath(params.returnTo);
  const libraryItem = libraryJourneyItem(params.libraryItem);
  const fromStarter = libraryItem && params.from === "first-lesson";

  return (
    <div className="space-y-6">
      <Link href={returnTo ?? (libraryItem ? `/teacher/activity-builder/library/${libraryItem}${fromStarter ? "?from=first-lesson" : ""}` : "/teacher/classes")} className="inline-flex min-h-11 items-center text-sm text-violet-700 underline">
        {returnTo || libraryItem ? "← Back to your activity" : "← Classes"}
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Create class</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Give your class a name. Students can join with its code when you are ready.
        </p>
      </div>
      {libraryItem ? <p role="status" className="max-w-md rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">After creating the class, you will return to your chosen activity to preview and assign it.</p> : null}
      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
      <form action={createTeacherClass} className="max-w-md space-y-4 rounded border bg-white p-6">
        {returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null}
        <input type="hidden" name="creation_key" value={crypto.randomUUID()} />
        {libraryItem ? <input type="hidden" name="library_item" value={libraryItem} /> : null}
        {fromStarter ? <input type="hidden" name="library_source" value="first-lesson" /> : null}
        <div>
          <label className="block text-sm font-medium" htmlFor="title">
            Class title
          </label>
          <input
            id="title"
            name="title"
            required
            placeholder="e.g. Grade 4 English"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-neutral-900">Class type</legend>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-neutral-200 px-3 py-2">
            <input
              type="radio"
              name="class_kind"
              value="regular"
              defaultChecked
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-semibold">
                {TEACHER_CLASS_KIND_LABELS.regular}
              </span>
              <span className="block text-xs text-neutral-600">
                Recurring enrolled class with a weekly schedule.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-neutral-200 px-3 py-2">
            <input type="radio" name="class_kind" value="trial" className="mt-1" />
            <span>
              <span className="block text-sm font-semibold">
                {TEACHER_CLASS_KIND_LABELS.trial}
              </span>
              <span className="block text-xs text-neutral-600">
                One-off or placement class. Parents can also book from your trial availability;
                confirming a request creates a trial class automatically.
              </span>
            </span>
          </label>
        </fieldset>
        <CreateClassSubmitButton />
      </form>
    </div>
  );
}
