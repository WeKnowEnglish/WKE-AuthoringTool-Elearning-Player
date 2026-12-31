import { requireTrialHost } from "@/lib/trial-classroom/server";
import { TeacherPageHeader } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import Link from "next/link";
import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { countPendingAccessRequests } from "@/lib/data/admin-users";
import { listAdminTeachers } from "@/lib/actions/admin-users";
import { countPendingWkeLibrarySubmissions } from "@/lib/actions/wke-library";

export const metadata = {
  title: "Admin — Teacher",
  robots: { index: false, follow: false },
};

export default async function TeacherAdminHubPage() {
  const trialHost = await requireTrialHost().then(()=>true).catch(()=>false);
  const [pendingCount, teachersResult, libraryPending] = await Promise.all([
    countPendingAccessRequests(),
    listAdminTeachers(),
    countPendingWkeLibrarySubmissions().catch(() => 0),
  ]);
  const teacherCount = teachersResult.ok ? teachersResult.teachers.length : null;

  return (
    <>
      <TeacherPageHeader title="Admin" description="Manage teacher access requests, teacher tiers, student PIN recovery, parent lesson packages, teacher communications, and WKE Library contributions." />

      <AdminSubnav active="hub" />
      {trialHost ? <Link href="/teacher/admin/trials" className="block rounded-xl border bg-white p-4 font-bold">Private family trials</Link> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/teacher/admin/history" className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">History</p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Signups &amp; account events</p>
        </Link>
        <Link
          href="/teacher/admin/requests"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Pending requests
          </p>
          <p className="mt-2 text-3xl font-bold text-neutral-900">{pendingCount}</p>
        </Link>
        <Link
          href="/teacher/admin/wke-library"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Library submissions
          </p>
          <p className="mt-2 text-3xl font-bold text-neutral-900">{libraryPending}</p>
        </Link>
        <Link href="/teacher/admin/training-discussions" className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Training discussions</p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Review public responses</p>
        </Link>
        <Link
          href="/teacher/admin/traffic"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Traffic sources
          </p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Where visits start</p>
        </Link>
        <Link href="/teacher/admin/leads" className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Contact leads</p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Adult contact requests &amp; unlocks</p>
        </Link>
        <Link
          href="/teacher/admin/teachers"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Teachers
          </p>
          <p className="mt-2 text-3xl font-bold text-neutral-900">
            {teacherCount ?? "—"}
          </p>
        </Link>
        <Link
          href="/teacher/admin/communications"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Communications
          </p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Email teachers</p>
        </Link>
        <Link
          href="/teacher/admin/students"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Students
          </p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Search &amp; recover</p>
        </Link>
        <Link
          href="/teacher/admin/guardians"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Family access
          </p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Guardians &amp; audit</p>
        </Link>
        <Link
          href="/teacher/admin/packages"
          className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Lesson packages
          </p>
          <p className="mt-2 text-lg font-bold text-neutral-900">Prices &amp; 8-lesson packs</p>
        </Link>
      </div>

      <p className="text-sm text-neutral-600">
        Curriculum tools stay at{" "}
        <Link href="/teacher/dictionary/review" className="font-semibold underline">
          Lexicon review
        </Link>
        .
      </p>
    </>
  );
}
