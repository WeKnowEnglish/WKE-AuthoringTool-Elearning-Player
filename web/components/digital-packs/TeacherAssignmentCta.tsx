import Link from "next/link";
import { teacherAssignmentSignupHref } from "@/lib/auth/teacher-signup-destination";

export function TeacherAssignmentCta({ teacherPath }: { teacherPath: string }) {
  return <aside aria-label="For teachers" className="rounded-xl border border-violet-200 bg-white p-4 text-sm text-violet-950">
    <p className="font-bold">Want to use this in your class?</p>
    <p className="mt-1 text-slate-700">Save and assign this digital pack with a free Teacher Beta account. No application review is needed.</p>
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <Link className="inline-flex min-h-11 items-center rounded-lg bg-violet-700 px-3 py-2 font-bold text-white" prefetch={false} href={teacherAssignmentSignupHref(teacherPath)}>Assign this activity to my class</Link>
      <Link prefetch={false} href={teacherPath} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Already a teacher? Sign in</Link>
    </div>
  </aside>;
}
