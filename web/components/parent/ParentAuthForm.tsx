"use client";

import { useState } from "react";
import { AuthHeading, AuthInput } from "@/components/auth/AuthShell";
import styles from "@/components/auth/Auth.module.css";
import { useParentI18n } from "@/components/parent/ParentI18nProvider";
import { authCallbackRedirectUrl } from "@/lib/auth/auth-email-redirect";
import { createClient } from "@/lib/supabase/client";
import { safeParentPath } from "@/lib/parent/parent-routes";

type Props = {
  nextPath?: string;
  invitationMode?: boolean;
  emailLinkError?: string;
};

export function ParentAuthForm({ nextPath, invitationMode = false, emailLinkError }: Props) {
  const { t } = useParentI18n();
  const [mode, setMode] = useState<"sign_in" | "create">("sign_in");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showLinkError, setShowLinkError] = useState(Boolean(emailLinkError));

  const destination = safeParentPath(nextPath);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setShowLinkError(false);
    setMessage("");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        setError(t("login.errorEmail"));
        return;
      }
      if (password.length < 8) {
        setError(t("login.errorPassword"));
        return;
      }

      const supabase = createClient();
      if (mode === "sign_in") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) {
          setError(t("login.errorCredentials"));
          return;
        }
        window.location.assign(destination);
        return;
      }

      if (displayName.trim().length < 2) {
        setError(t("login.errorName"));
        return;
      }
      const callback = authCallbackRedirectUrl(
        destination,
        typeof window !== "undefined" ? window.location.origin : null,
      );
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: callback,
          data: { display_name: displayName.trim() },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data.session) {
        window.location.assign(destination);
        return;
      }
      setMessage(t(invitationMode ? "login.checkEmail" : "login.checkEmailRegular"));
    } catch {
      setError(t("login.errorGeneric"));
    } finally {
      setBusy(false);
    }
  }

  if(message&&!error)return <div className={styles.panel} role="status">
    <AuthHeading title={t("login.checkEmailHeading")} artKind="parent"/>
    <p className={styles.status}>{message}</p>
    <button type="button" className={styles.secondary} onClick={()=>{setMode("sign_in");setMessage("");setPassword("");}}>{t("login.signInLink")}</button>
  </div>;

  return <div className={styles.panel}>
    <AuthHeading title={invitationMode?t(mode==="create"?"login.invitationCreateHeading":"login.invitationHeading"):t(mode==="create"?"login.createHeading":"login.welcome")} subtitle={invitationMode?t("login.invitationSubtitle"):t("login.subtitle")} artKind="parent"/>
    <form onSubmit={onSubmit} className={styles.form}>
      {mode==="create"?<div className={styles.field}>
        <label htmlFor="parent-display-name">{t("login.name")}</label>
        <AuthInput kind="name"><input id="parent-display-name" className={styles.input} value={displayName} onChange={event=>setDisplayName(event.target.value)} autoComplete="name" required placeholder={t("login.namePlaceholder")} disabled={busy}/></AuthInput>
      </div>:null}
      <div className={styles.field}>
        <label htmlFor="parent-email">{t("login.email")}</label>
        <AuthInput kind="mail"><input id="parent-email" type="email" className={styles.input} value={email} onChange={event=>setEmail(event.target.value)} autoComplete="email" required placeholder={t("login.emailPlaceholder")} disabled={busy}/></AuthInput>
      </div>
      <div className={styles.field}>
        <label htmlFor="parent-password">{t("login.password")}</label>
        <AuthInput kind="password"><input id="parent-password" type="password" className={styles.input} value={password} onChange={event=>setPassword(event.target.value)} autoComplete={mode==="create"?"new-password":"current-password"} minLength={8} required aria-describedby={mode==="create"?"parent-password-rule":undefined} placeholder={t("login.passwordPlaceholder")} disabled={busy}/></AuthInput>
        {mode==="create"?<p id="parent-password-rule" className={styles.hint}>{t("login.passwordRule")}</p>:null}
      </div>
      {showLinkError?<p role="alert" className={styles.message}>{t(emailLinkError==="email_link_signin_browser"?"login.emailLinkBrowser":emailLinkError==="email_link_unavailable"?"login.errorGeneric":"login.emailLinkInvalid")}</p>:null}
      {error?<p role="alert" className={styles.message}>{error}</p>:null}
      <button type="submit" disabled={busy} className={styles.primary}>{busy?t("login.busy"):mode==="create"?t(invitationMode?"login.submitCreateInvite":"login.submitCreate"):t(invitationMode?"login.submitSignInInvite":"login.submitSignIn")}</button>
    </form>
    <div className={styles.switchRow}><button type="button" disabled={busy} className={styles.secondary} onClick={()=>{setMode(mode==="create"?"sign_in":"create");setError("");setShowLinkError(false);setMessage("");}}>{t(mode==="create"?"login.signInLink":"login.createLink")}</button></div>
    {invitationMode?<p className={styles.notice}>{t("login.inviteHint")}</p>:null}
  </div>;
}
