import Link from "next/link";
import { AuthShell, AuthHeading, AuthRoleSelector } from "@/components/auth/AuthShell";
import styles from "@/components/auth/Auth.module.css";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default function TeacherResetPasswordPage() {
  return <AuthShell backHref="/login?portal=teacher">
    <AuthRoleSelector active="teacher"/>
    <AuthHeading title="Set a new password" subtitle="Open the reset link from your email before choosing a password." artKind="reset"/>
    <ResetPasswordForm/>
    <Link href="/login?portal=teacher" className={styles.secondary}>Teacher sign in</Link>
  </AuthShell>;
}
