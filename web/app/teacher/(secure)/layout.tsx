import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { TeacherSecureShell } from "@/components/teacher/TeacherSecureShell";
import {
  getTeacherTier,
  getTeacherAccessStatus,
  isAdmin,
  isTeacherBeta,
  isTeacher,
  mustChangePassword,
  TEACHER_SET_PASSWORD_PATH,
} from "@/lib/auth/roles";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { TEACHER_RETURN_PATH_HEADER, teacherSignInHref } from "@/lib/auth/teacher-return-path";

export const dynamic = "force-dynamic";

export default async function TeacherSecureLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getRequestAuth();

  if (!user) {
    redirect(teacherSignInHref((await headers()).get(TEACHER_RETURN_PATH_HEADER)));
  }
  if (!isTeacher(user)) {
    const status = getTeacherAccessStatus(user);
    redirect(
      `/login?portal=teacher&error=${status === "approved" ? "not_teacher" : `teacher_${status}`}`,
    );
  }
  if (mustChangePassword(user)) {
    redirect(TEACHER_SET_PASSWORD_PATH);
  }

  return (
    <TeacherSecureShell
      userId={user.id}
      userEmail={user.email ?? ""}
      teacherTier={getTeacherTier(user) ?? "light"}
      teacherBeta={isTeacherBeta(user)}
      isAdmin={isAdmin(user)}
    >
      {children}
    </TeacherSecureShell>
  );
}
