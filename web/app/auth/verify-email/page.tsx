import Link from "next/link";
import { AuthHeading, AuthInput, AuthShell } from "@/components/auth/AuthShell";
import styles from "@/components/auth/Auth.module.css";
import { teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Verify teacher email",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

type Props = { searchParams?: Promise<{ next?: string; error?: string }> };
const notices: Record<string, string> = {
  invalid: "We couldn't verify this code. Check your email address and code, then try again. If you already confirmed your account, sign in instead.",
  unavailable: "Verification is temporarily unavailable. Please try again later.",
  session: "You're already signed in on this device. Sign out first, or use a private browser to verify another account.",
};

export default async function TeacherVerifyEmailPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  const next = teacherSignupDestination(sp.next);
  const signInHref = "/login?" + new URLSearchParams({
    portal: "teacher",
    ...(next !== "/teacher/beta" ? { next } : {}),
  });
  const notice = typeof sp.error === "string" && Object.hasOwn(notices, sp.error) ? notices[sp.error] : null;

  return <AuthShell backHref={signInHref} backLabel="Sign in">
    <div className={styles.panel}>
      <AuthHeading title="Verify your teacher email" artKind="signup"
        subtitle="Enter the email address you used to register and the verification code, if your signup email includes one."/>
      <form method="post" action="/auth/verify-email/submit" className={styles.form}>
        {next !== "/teacher/beta" ? <input type="hidden" name="next" value={next}/> : null}
        <div className={styles.field}>
          <label htmlFor="verify-email-address">Email address</label>
          <AuthInput kind="mail"><input id="verify-email-address" name="email" type="email"
            autoComplete="email" required maxLength={254} className={styles.input}
            placeholder="Enter your email"/></AuthInput>
        </div>
        <div className={styles.field}>
          <label htmlFor="verify-email-code">Verification code</label>
          <AuthInput kind="password"><input id="verify-email-code" name="code" type="text"
            inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={8}
            pattern="[0-9]{6}|[0-9]{8}" className={styles.input} placeholder="Verification code"
            aria-describedby="verify-email-code-hint"/></AuthInput>
          <p id="verify-email-code-hint" className={styles.hint}>Use the code from your signup email. You can enter it on any device.</p>
        </div>
        {notice ? <p role="alert" className={styles.message}>{notice}</p> : null}
        <button type="submit" className={styles.primary}>Verify email</button>
      </form>
      <p className={styles.notice}>Received only a confirmation link? Use the link in that email. Already confirmed? Sign in with your email and password.</p>
      <Link className={styles.secondary} href={signInHref}>Back to teacher sign in</Link>
    </div>
  </AuthShell>;
}
