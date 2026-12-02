import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { AdminTeachersClient } from "@/components/teacher/admin/AdminTeachersClient";
import { listAdminTeachers } from "@/lib/actions/admin-users";
import { CreateTeacherBetaTestAccountForm } from "@/components/teacher/admin/CreateTeacherBetaTestAccountForm";

export const metadata = {
  title: "Teachers — Admin",
  robots: { index: false, follow: false },
};

export default async function TeacherAdminTeachersPage() {
  const listed = await listAdminTeachers();

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Teachers</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Create a beta test account, manage Beta, Light, or Plus access, suspend or restore access,
          and resend secure setup invitations.
        </p>
      </div>

      <AdminSubnav active="teachers" />

      {listed.ok ? (
        <>
          <CreateTeacherBetaTestAccountForm />
          <AdminTeachersClient teachers={listed.teachers} />
        </>
      ) : (
        <p className="text-sm text-red-600" role="alert">
          {listed.error}
        </p>
      )}
    </>
  );
}
