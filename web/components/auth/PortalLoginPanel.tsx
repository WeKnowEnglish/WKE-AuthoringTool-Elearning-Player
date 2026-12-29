"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { studentLoginPath } from "@/lib/auth/student-login";
import { AuthHeading, AuthInput, AuthRoleSelector } from "@/components/auth/AuthShell";
import styles from "./Auth.module.css";
import { registerStudentAccount, updateStudentLearningBand } from "@/lib/actions/student-auth";
import { teacherEmailVerificationHref } from "@/lib/auth/teacher-signup-destination";
import { authCallbackRedirectUrl } from "@/lib/auth/auth-email-redirect";
import { migrateLocalStorageToStudentStorageId } from "@/lib/auth/student-storage-migrate";
import { resolvePostLoginPath } from "@/lib/auth/post-login-path";
import { getAppRole } from "@/lib/auth/roles";
import { resolveLearningBand } from "@/lib/auth/student-bands";
import { setStudentStorageIdCache } from "@/lib/auth/student-storage-id";
import { ensureMasteryHydratedForCurrentStudent, pushLocalMasteryBacklogForCurrentStudent } from "@/lib/mastery/supabase-sync";
import {
  normalizeUsername,
  usernameToStudentEmail,
} from "@/lib/auth/student-credentials";
import {
  isStudentSelfRegistrationEnabled,
  STUDENT_SELF_REGISTRATION_DISABLED_MESSAGE,
} from "@/lib/auth/student-registration-policy";
import {
  learningBandLabel,
  type LearningBand,
} from "@/lib/learning-band";
import { writeLearningBandCookie } from "@/lib/learning-band-cookie";
import { setLearningBand } from "@/lib/progress/local-storage";
import { createClient } from "@/lib/supabase/client";
import { TeacherSignupForm } from "@/components/auth/TeacherSignupForm";
import { recordAppDiagnostic } from "@/lib/app-diagnostics/client";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";

export type PortalKind = "student" | "teacher";

type Props = {
  /**
   * Login door / sign-up track.
   * Sign-up uses this band. Sign-in uses the account's saved band for redirect.
   */
  learningBand?: LearningBand | null;
  /** When true, hide teacher tab (Secondary student portal). */
  studentOnly?: boolean;
  /** Single public student door: band choice only for registration or legacy setup. */
  simpleStudentDoor?: boolean;
  defaultPortal?: PortalKind;
  initialTeacherMode?: "sign_in" | "sign_up";
  nextPath?: string;
  initialError?: string;
  initialMessage?: string;
  className?: string;
  headingLevel?: 1 | 2;
};

function formatAuthError(code: string | undefined): string {
  if (!code) return "";
  if (code === "not_teacher") return "That account is not a teacher.";
  const human: Record<string, string> = {
    invalid_credentials: "Wrong username or secret code.",
    email_link_signin_browser: "This browser could not finish signing you in. Your email may already be confirmed. Try signing in with your email and password.",
    email_link_recovery_browser: "This reset link needs the browser where you requested it. Request a new password reset here and open the new email in this browser.",
    email_link_invalid: "This email link is invalid or expired. If you already confirmed your email, sign in. For a password reset, request a new link.",
    email_link_unavailable: "We could not complete the email link. Please try again later.",
    invalid_or_expired_invitation: "This invitation is invalid or expired. Ask the administrator for a new invitation.",
    invalid_or_expired_link_missing_code: "This email link is incomplete or expired. Try signing in, or request a new reset link.",
  };
  return human[code] ?? (/pkce.*verifier|code verifier/i.test(code) ? human.email_link_signin_browser : "We could not complete sign-in. Please try again.");
}

export function PortalLoginPanel({
  learningBand,
  studentOnly = false,
  simpleStudentDoor = false,
  defaultPortal = "student",
  initialTeacherMode,
  nextPath,
  initialError,
  initialMessage,
  className,
  headingLevel = 1,
}: Props) {
  const hydrated = useClientHydrated();
  const studentSelfRegistrationEnabled = isStudentSelfRegistrationEnabled();
  const [portal, setPortal] = useState<PortalKind>(studentOnly ? "student" : defaultPortal);
  const [studentMode, setStudentMode] = useState<"sign_in" | "sign_up">("sign_in");
  const [signupBand, setSignupBand] = useState<LearningBand | null>(learningBand ?? null);

  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [needsBandHelp, setNeedsBandHelp] = useState(false);
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");

  const [message, setMessage] = useState(() => formatAuthError(initialError));
  const [info, setInfo] = useState(() =>
    initialMessage === "password_updated" ?
      "Password updated. Sign in with your new password."
    : "",
  );
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [teacherMode, setTeacherMode] = useState<"sign_in" | "sign_up">(
    initialTeacherMode ?? (initialError || initialMessage || nextPath ? "sign_in" : "sign_up"),
  );

  async function finishStudentSession(
    band: LearningBand,
    opts?: { persistBand?: boolean; authUserId?: string; migrateGuestProgress?: boolean },
  ) {
    if (opts?.authUserId) {
      setStudentStorageIdCache(opts.authUserId);
      if (opts.migrateGuestProgress) {
        migrateLocalStorageToStudentStorageId(opts.authUserId);
      }
      void ensureMasteryHydratedForCurrentStudent()
        .then(() =>
          opts.migrateGuestProgress ? pushLocalMasteryBacklogForCurrentStudent() : undefined,
        )
        .catch(() => undefined);
    }
    setLearningBand(band);
    writeLearningBandCookie(band);
    if (opts?.persistBand !== false) {
      void updateStudentLearningBand(band).catch(() => undefined);
    }
    const path = resolvePostLoginPath({
      role: "student",
      learningBand: band,
      next: nextPath,
    });
    // Use a full request after sign-in so the Primary server component receives
    // the newly written Supabase auth cookies on its very first render.
    window.location.assign(path);
  }

  async function onStudentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setInfo("");
    setNeedsBandHelp(false);

    if (!username.trim()) {
      setMessage("Enter your username.");
      return;
    }
    if (!/^\d{4,6}$/.test(pin.trim())) {
      setMessage("Secret code must be 4–6 numbers.");
      return;
    }
    if (studentMode === "sign_up" && pin.trim().length !== 6) {
      setMessage("Choose a secret code with 6 numbers.");
      return;
    }

    setLoading(true);
    recordAppDiagnostic("student", "authentication", "login_submitted", {
      portal: "student",
      mode: studentMode,
    }, { status: "started" });

    try {
      const normalized = normalizeUsername(username);
      const email = usernameToStudentEmail(normalized);
      const pinValue = pin.trim();
      const doorBand = learningBand ?? signupBand;

      if (studentMode === "sign_up") {
        if (!doorBand) {
          setMessage("Choose Primary or Secondary for your new account.");
          return;
        }
        const registered = await registerStudentAccount({
          username,
          pin: pinValue,
          learningBand: doorBand,
        });
        if (!registered.ok) {
          setMessage(registered.error);
          return;
        }
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: pinValue,
      });
      if (error) {
        recordAppDiagnostic("student", "authentication", "login_failed", {
          portal: "student",
          reason: "invalid_credentials",
        }, { kind: "error", status: "failed", errorCode: "invalid_credentials" });
        setMessage(
          studentMode === "sign_up" ?
            "Account created but sign-in failed. Try signing in."
          : "Wrong username or secret code.",
        );
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const role = getAppRole(user);
      if (role === "teacher") {
        await supabase.auth.signOut();
        setMessage(simpleStudentDoor ? "Teachers sign in with their email on the teacher sign-in page." : "Use the Teacher tab to sign in with your email.");
        return;
      }
      if (role !== "student") {
        await supabase.auth.signOut();
        setMessage("This account cannot be used here.");
        return;
      }

      recordAppDiagnostic("student", "authentication", "login_succeeded", {
        portal: "student",
        mode: studentMode,
      }, { status: "succeeded" });

      if (studentMode === "sign_up") {
        if (!doorBand) {
          setMessage("Pick Primary or Secondary on the home screen first.");
          return;
        }
        await finishStudentSession(doorBand, {
          persistBand: true,
          authUserId: user?.id,
          migrateGuestProgress: false,
        });
        return;
      }

      // Sign-in: account band drives redirect; login door cannot overwrite it.
      const accountBand = resolveLearningBand(user?.user_metadata?.learning_band);
      if (accountBand) {
        await finishStudentSession(accountBand, {
          persistBand: false,
          authUserId: user?.id,
          migrateGuestProgress: true,
        });
        return;
      }

      if (doorBand) {
        await finishStudentSession(doorBand, {
          persistBand: true,
          authUserId: user?.id,
          migrateGuestProgress: true,
        });
        return;
      }

      setMessage(simpleStudentDoor
        ? "Your account has no learning space yet. Ask your teacher which space to use."
        : "Pick Primary or Secondary on the home screen first.");
      if (simpleStudentDoor) setNeedsBandHelp(true);
      await supabase.auth.signOut();
    } catch {
      recordAppDiagnostic("student", "authentication", "login_failed", {
        portal: "student",
        reason: "connection_failed",
      }, { kind: "error", status: "failed", errorCode: "auth_connection_failed" });
      setMessage("We couldn't connect to the sign-in service. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function onTeacherSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setInfo("");
    setLoading(true);
    recordAppDiagnostic("teacher", "authentication", "login_submitted", {
      portal: "teacher",
    }, { status: "started" });

    try {
      const response = await fetch("/api/auth/password-login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: teacherEmail.trim(),
          password: teacherPassword,
          expectedRole: "teacher",
        }),
      });
      const result = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        mustChangePassword?: boolean;
        teacherBeta?: boolean;
      } | null;
      if (!response.ok || !result?.ok) {
        recordAppDiagnostic("teacher", "authentication", "login_failed", {
          portal: "teacher",
          reason: "authentication_rejected",
        }, { kind: "error", status: "failed", errorCode: "teacher_auth_rejected" });
        setMessage(result?.error ?? "We couldn't complete sign-in. Please try again.");
        return;
      }
      const path = resolvePostLoginPath({
        role: "teacher",
        next: nextPath,
        mustChangePassword: result.mustChangePassword === true,
        teacherBeta: result.teacherBeta === true,
      });
      recordAppDiagnostic("teacher", "authentication", "login_succeeded", {
        portal: "teacher",
      }, { status: "succeeded" });
      // Force a new document request after authentication. A client-side
      // transition can reuse an unauthenticated App Router response before the
      // freshly written Supabase cookies are visible to the server, which
      // sends the teacher straight back to the login page on managed hosts.
      window.location.assign(path);
    } catch {
      recordAppDiagnostic("teacher", "authentication", "login_failed", {
        portal: "teacher",
        reason: "connection_failed",
      }, { kind: "error", status: "failed", errorCode: "auth_connection_failed" });
      setMessage("We couldn't connect to the sign-in service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function sendTeacherReset(e: React.FormEvent) {
    e.preventDefault();
    setInfo("");
    setMessage("");
    if (!teacherEmail.trim()) {
      setMessage("Enter your email above, then click Forgot password.");
      return;
    }
    setResetLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(teacherEmail.trim(), {
        redirectTo: authCallbackRedirectUrl(
          "/teacher/reset-password",
          typeof window !== "undefined" ? window.location.origin : null,
        ),
      });
      if (error) {
        setMessage(error.message);
        return;
      }
      setInfo("Check your email for a reset link.");
    } finally {
      setResetLoading(false);
    }
  }

  const bandChoice = learningBand ?? signupBand;
  const studentHeading = studentMode === "sign_up" ? "Start learning" : "Welcome back";
  const pathName = bandChoice ? learningBandLabel(bandChoice) : "Student";
  return <div className={clsx(styles.panel,simpleStudentDoor && styles.studentDoor,className)}>
    {!simpleStudentDoor ? <AuthRoleSelector active={portal} studentOnly={studentOnly} onSelect={kind=>{
      setPortal(kind);setMessage("");setInfo("");
    }}/> : null}
    {portal==="student"?<>
      <AuthHeading title={studentHeading} artKind="student"
        badge={simpleStudentDoor ? undefined : pathName}
        subtitle={simpleStudentDoor ? (studentMode==="sign_up"
          ? "Choose your learning space and create your account."
          : "Sign in to continue learning with We Know English.") : undefined}
        level={headingLevel}/>
      <form onSubmit={onStudentSubmit} className={styles.form} data-login-ready={hydrated ? "true" : "false"} noValidate id="student-login-form">
        <div className={styles.field}>
          <label htmlFor="portal-username">Username</label>
          <AuthInput kind="name"><input id="portal-username" type="text" required autoComplete="username" disabled={!hydrated || loading} value={username} onChange={e=>setUsername(e.target.value)} className={styles.input} placeholder="Enter your username"/></AuthInput>
        </div>
        <div className={styles.field}>
          <label htmlFor="portal-pin">Secret code</label>
          <AuthInput kind="password"><input id="portal-pin" type={showPin ? "text" : "password"} required inputMode="numeric" autoComplete={studentMode==="sign_up"?"new-password":"current-password"} disabled={!hydrated || loading} pattern={studentMode==="sign_up"?"\\d{6}":"\\d{4,6}"} maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,6))} className={styles.input} placeholder={studentMode==="sign_up"?"6 numbers":"4–6 numbers"}/>{simpleStudentDoor ? <button type="button" className={styles.reveal} aria-label={showPin ? "Hide secret code" : "Show secret code"} aria-pressed={showPin} disabled={!hydrated || loading} onClick={()=>setShowPin(value=>!value)}>{showPin ? <EyeOff size={20} aria-hidden/> : <Eye size={20} aria-hidden/>}</button> : null}</AuthInput>
          {studentMode==="sign_up"?<p className={styles.hint}>Choose a 6-number secret code.</p>:null}
        </div>
        {(!simpleStudentDoor || studentMode==="sign_up") ? <div className={styles.path}><span className={styles.pathTitle}>Learning space</span>
          <div className={styles.pathChoices} role="group" aria-label="Learning space">
            {(["a1","a2"] as const).map(band=>learningBand?
              learningBand===band?<span key={band} className={styles.pathChoice} data-active="true" aria-current="page">{learningBandLabel(band)}</span>:<Link key={band} className={styles.pathChoice} href={band==="a1"?"/primary/login":"/secondary/login"}>{learningBandLabel(band)}</Link>
              :<button key={band} type="button" disabled={!hydrated || loading} className={styles.pathChoice} data-active={signupBand===band||undefined} aria-pressed={signupBand===band} onClick={()=>setSignupBand(band)}>{learningBandLabel(band)}</button>)}
          </div>
        </div> : null}
        {message?<p className={styles.message} role="alert">{message}</p>:null}
        {info?<p role="status" className={styles.status}>{info}</p>:null}
        {needsBandHelp && simpleStudentDoor ? (
          <div className={styles.pathChoices} role="group" aria-label="Choose the learning space your teacher gave you">
            <Link className={styles.pathChoice} href={studentLoginPath("a1", nextPath)}>Primary</Link>
            <Link className={styles.pathChoice} href={studentLoginPath("a2", nextPath)}>Secondary</Link>
          </div>
        ) : null}
        <button type="submit" className={styles.primary} disabled={!hydrated || loading}>{loading?"Please wait…":studentMode==="sign_up"?"Create account":"Sign in"}</button>
      </form>
      {studentSelfRegistrationEnabled?<div className={styles.switchRow}>
        <button type="button" className={styles.secondary} disabled={loading} onClick={()=>{setStudentMode(studentMode==="sign_in"?"sign_up":"sign_in");if(simpleStudentDoor && studentMode==="sign_up")setSignupBand(learningBand ?? null);setShowPin(false);setNeedsBandHelp(false);setMessage("");setInfo("");}}>{studentMode==="sign_in"?"Create a student account":"Already registered? Sign in"}</button>
      </div>:<p className={styles.notice}>{STUDENT_SELF_REGISTRATION_DISABLED_MESSAGE}</p>}
      {simpleStudentDoor ? <div className={styles.studentHelp}>
        <Link href="/join-class" className={styles.secondary}><KeyRound size={16} aria-hidden/>Have a class code? Join a class</Link>
        <p className={styles.notice}>Forgot your secret code? Ask your teacher or parent to help you reset it.</p>
      </div> : null}
    </>:teacherMode==="sign_up"?<TeacherSignupForm nextPath={nextPath} headingLevel={headingLevel} onCancel={()=>{setTeacherMode("sign_in");setMessage("");setInfo("");}}/>:<>
      <AuthHeading title="Welcome back, teacher" artKind="teacher" level={headingLevel}/>
      <form onSubmit={onTeacherSubmit} className={styles.form} data-login-ready={hydrated ? "true" : "false"}>
        <div className={styles.field}>
          <label htmlFor="portal-teacher-email">Email</label>
          <AuthInput kind="mail"><input id="portal-teacher-email" type="email" required autoComplete="email" disabled={!hydrated || loading} value={teacherEmail} onChange={e=>setTeacherEmail(e.target.value)} className={styles.input} placeholder="Enter your email"/></AuthInput>
        </div>
        <div className={styles.field}>
          <div className={styles.labelRow}><label htmlFor="portal-teacher-password">Password</label>
            <button type="button" disabled={!hydrated||resetLoading||loading} onClick={e=>void sendTeacherReset(e)} className={styles.secondary}>{resetLoading?"Sending…":"Forgot password?"}</button>
          </div>
          <AuthInput kind="password"><input id="portal-teacher-password" type="password" required autoComplete="current-password" disabled={!hydrated || loading} value={teacherPassword} onChange={e=>setTeacherPassword(e.target.value)} className={styles.input} placeholder="Enter your password"/></AuthInput>
        </div>
        {message?<p role="alert" className={styles.message}>{message}</p>:null}
        {info?<p role="status" className={styles.status}>{info}</p>:null}
        <button type="submit" disabled={!hydrated || loading} className={styles.primary}>{loading?"Signing in…":"Teacher sign in"}</button>
      </form>
      <Link className={styles.secondary} href={teacherEmailVerificationHref(nextPath)}>Have a signup verification code?</Link>
      <div className={styles.switchRow}><span>New here?</span><button type="button" disabled={loading} className={styles.secondary} onClick={()=>{setTeacherMode("sign_up");setMessage("");setInfo("");}}>Create a free beta account</button></div>
    </>}
  </div>;
}
