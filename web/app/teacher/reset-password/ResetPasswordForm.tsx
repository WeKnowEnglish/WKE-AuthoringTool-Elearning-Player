"use client";

import { AuthInput } from "@/components/auth/AuthShell";
import styles from "@/components/auth/Auth.module.css";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setHasSession(!!session);
      setReady(true);
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Use at least 8 characters.");
      return;
    }
    if (password !== password2) {
      setMessage("Passwords do not match.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }
    await supabase.auth.signOut();
    router.push("/login?portal=teacher&message=password_updated");
    router.refresh();
  }

  if (!ready) return <p className={styles.notice} role="status">Checking your reset link…</p>;
  if (!hasSession) return <div className={styles.infoBox} role="status">
    <p>No active reset session. Open the password reset link from your email again, or request a new link from the sign-in page.</p>
    <p>Links expire and only work once.</p>
  </div>;
  return <form onSubmit={e=>void onSubmit(e)} className={styles.form}>
    <div className={styles.field}>
      <label htmlFor="pw1">New password</label>
      <AuthInput kind="password"><input id="pw1" type="password" required autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className={styles.input} aria-describedby="reset-password-rule" placeholder="Enter a new password"/></AuthInput>
      <p id="reset-password-rule" className={styles.hint}>At least 8 characters</p>
    </div>
    <div className={styles.field}>
      <label htmlFor="pw2">Confirm password</label>
      <AuthInput kind="password"><input id="pw2" type="password" required autoComplete="new-password" minLength={8} value={password2} onChange={e=>setPassword2(e.target.value)} className={styles.input} placeholder="Confirm your new password"/></AuthInput>
    </div>
    {message?<p className={styles.message} role="alert">{message}</p>:null}
    <button type="submit" disabled={loading} className={styles.primary}>{loading?"Updating…":"Update password"}</button>
  </form>;
}
