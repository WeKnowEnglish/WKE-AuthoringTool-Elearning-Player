"use client";

import { useEffect, useState } from "react";
import { AuthHeading, AuthInput } from "./AuthShell";
import styles from "./Auth.module.css";
import Link from "next/link";
import { teacherEmailVerificationHref, teacherSignupDestination } from "@/lib/auth/teacher-signup-destination";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";
import { signUpTeacherBeta } from "@/lib/actions/teacher-beta";

/** Public signup grants Beta after email confirmation; existing accounts sign in. */
export function TeacherSignupForm({ onCancel, nextPath, headingLevel=1 }: { onCancel: () => void; nextPath?: string; headingLevel?: 1|2 }) {
  const hydrated = useClientHydrated();
  useEffect(() => { trackTeacherConversion("signup_form_opened"); }, []);
  const [fields, setFields] = useState({ fullName: "", email: "", school: "", password: "", website: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    trackTeacherConversion("signup_submit_clicked");
    setError("");
    setLoading(true);
    try {
      const result = await signUpTeacherBeta(fields, nextPath);
      if (!result.ok) { setError(result.error); return; }
      setFields((value) => ({ ...value, password: "" }));
      if (result.signedIn) {
        // A fresh document request observes newly issued authentication cookies.
        window.location.assign(teacherSignupDestination(nextPath));
        return;
      }
      setSubmitted(true);
    } catch {
      trackTeacherConversion("signup_request_failed");
      setError("Signup is temporarily unavailable. Please try again later.");
    } finally { setLoading(false); }
  }

  if (submitted) return <div role="status" className={styles.panel}>
    <AuthHeading title="Check your email" artKind="signup" level={headingLevel}/>
    <div className={styles.infoBox}>
      <p>If this email can be registered, you will receive a confirmation email. Use its confirmation link, or enter its verification code if one is included, to receive automatic Teacher Beta access.</p>
      <p>Already registered? Sign in or use the password reset option. Check your spam folder if the email does not arrive.</p>
    </div>
    <Link className={styles.primary} href={teacherEmailVerificationHref(nextPath)}>I have a verification code</Link>
    <button type="button" className={styles.secondary} onClick={onCancel}>Back to teacher sign in</button>
  </div>;

  return <div className={styles.panel}>
    <AuthHeading title="Start teaching" artKind="signup" badge="Free Teacher Beta access" subtitle="Confirm your email to start creating activities and managing classes." level={headingLevel}/>
    <form onSubmit={onSubmit} onInvalidCapture={()=>trackTeacherConversion("signup_validation_blocked")} className={styles.form}>
      {([
        ["fullName","Full name","text","name",120,"name","Enter your full name"],
        ["email","Email","email","email",254,"mail","Enter your email"],
        ["password","Password","password","new-password",128,"password","Enter your password"],
        ["school","School or organization (optional)","text","organization",180,"school","Enter your school name"],
      ] as const).map(([key,label,type,autoComplete,maxLength,kind,placeholder])=><div key={key} className={styles.field}>
        <label htmlFor={"teacher-signup-"+key}>{label}</label>
        <AuthInput kind={kind}><input id={"teacher-signup-"+key} className={styles.input} required={key!=="school"} type={type} autoComplete={autoComplete} minLength={key==="password"?10:undefined} maxLength={maxLength}
          disabled={!hydrated||loading} value={fields[key]} onChange={event=>setFields({...fields,[key]:event.target.value})} placeholder={placeholder} aria-describedby={key==="password"?"teacher-signup-password-rule":undefined}/></AuthInput>
        {key==="password"?<p id="teacher-signup-password-rule" className={styles.hint}>At least 10 characters</p>:null}
      </div>)}
      <label className="hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={event=>setFields({...fields,website:event.target.value})}/></label>
      {error?<p role="alert" className={styles.message}>{error}</p>:null}
      <button type="submit" disabled={!hydrated||loading} className={styles.primary}>{loading?"Creating account…":"Create beta account"}</button>
    </form>
    <div className={styles.switchRow}><span>Already registered?</span><button type="button" disabled={!hydrated||loading} onClick={onCancel} className={styles.secondary}>Sign in instead</button></div>
  </div>;
}
