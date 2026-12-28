"use client";

import { AuthInput } from "@/components/auth/AuthShell";
import styles from "@/components/auth/Auth.module.css";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { completeTeacherPasswordInduction } from "@/lib/actions/teacher-password";
import { TEACHER_DEFAULT_PATH } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/client";

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  autoComplete: string;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}
      </label>
      <AuthInput kind="password">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={autoComplete}
          minLength={12}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={styles.input} aria-describedby="induction-password-rule"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          className={styles.secondary}
          aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </AuthInput>
    </div>
  );
}

export function SetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const result = await completeTeacherPasswordInduction({
        password,
        passwordConfirm,
      });
      if (!result.ok) {
        setMessage(result.error);
        return;
      }

      const supabase = createClient();
      await supabase.auth.refreshSession();
      router.push(TEACHER_DEFAULT_PATH);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className={styles.form}>
      <PasswordField
        id="new-password"
        label="New password"
        value={password}
        onChange={setPassword}
        visible={showPassword}
        onToggleVisible={() => setShowPassword((v) => !v)}
        autoComplete="new-password"
      />
      <PasswordField
        id="confirm-password"
        label="Confirm password"
        value={passwordConfirm}
        onChange={setPasswordConfirm}
        visible={showConfirm}
        onToggleVisible={() => setShowConfirm((v) => !v)}
        autoComplete="new-password"
      />
      <p id="induction-password-rule" className={styles.hint}>Use at least 12 characters. A memorable passphrase works well.</p>
      {message ? (
        <p className={styles.message} role="alert">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className={styles.primary}
      >
        {loading ? "Saving…" : "Save password and continue"}
      </button>
    </form>
  );
}
