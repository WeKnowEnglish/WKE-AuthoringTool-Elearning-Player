import { AuthShell, AuthHeading } from "@/components/auth/AuthShell";
import { redirect } from "next/navigation";
import { SetPasswordForm } from "./SetPasswordForm";
import {
  isTeacher,
  LOGIN_PATH,
  mustChangePassword,
  TEACHER_DEFAULT_PATH,
} from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TeacherSetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`${LOGIN_PATH}?portal=teacher&next=/teacher/set-password`);
  }
  if (!isTeacher(user)) {
    redirect(`${LOGIN_PATH}?portal=teacher&error=not_teacher`);
  }
  if (!mustChangePassword(user)) {
    redirect(TEACHER_DEFAULT_PATH);
  }

  return <AuthShell backHref="/login?portal=teacher">
    <AuthHeading title="Choose your password" subtitle="Your invitation has been verified. Choose a secure password to enter the teacher portal." artKind="reset"/>
    <SetPasswordForm/>
  </AuthShell>;
}
