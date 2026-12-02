"use client";

import { useState } from "react";
import { signUpTeacherBeta } from "@/lib/actions/teacher-beta";

/** Kept under the existing import so all teacher login entry points share signup. */
export function TeacherAccessRequestForm({ onCancel }: { onCancel: () => void }) {
  const [fields, setFields] = useState({ fullName: "", email: "", school: "", reason: "", password: "", website: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signUpTeacherBeta(fields);
      if (!result.ok) { setError(result.error); return; }
      setFields((value) => ({ ...value, password: "" }));
      if (result.signedIn) {
        // A fresh document request observes newly issued authentication cookies.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/teacher/beta");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Signup is temporarily unavailable. Please try again later.");
    } finally { setLoading(false); }
  }

  if (submitted) return (
    <div role="status" className="space-y-3 rounded-xl border-2 border-emerald-700 bg-emerald-50 p-4">
      <h2 className="text-lg font-extrabold text-emerald-950">Check your email</h2>
      <p className="text-sm text-emerald-900">If this email can be registered, you will receive a confirmation link. Confirm your email to receive automatic Teacher Beta access. Then sign in to start your first lesson.</p>
      <p className="text-sm text-emerald-900">Already registered? Sign in or use the password reset option. Check your spam folder if the email does not arrive.</p>
      <button type="button" className="text-sm font-bold underline" onClick={onCancel}>Back to teacher sign in</button>
    </div>
  );

  const inputClass = "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2";
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <h2 className="text-lg font-extrabold text-kid-ink">Join the teacher beta</h2>
        <p className="mt-1 text-sm text-kid-ink/75">Create an account and confirm your email for automatic beta access: WKE Library, activity creation, and your own classes.</p>
      </div>
      {([
        ["fullName", "Full name", "text", "name", 120],
        ["email", "Email", "email", "email", 254],
        ["school", "School or organization", "text", "organization", 180],
        ["password", "Password (at least 10 characters)", "password", "new-password", 128],
      ] as const).map(([key, label, type, autoComplete, maxLength]) => (
        <label key={key} className="block text-sm font-semibold">
          {label}
          <input className={inputClass} required type={type} autoComplete={autoComplete}
            minLength={key === "password" ? 10 : undefined} maxLength={maxLength}
            disabled={loading} value={fields[key]}
            onChange={(event) => setFields({ ...fields, [key]: event.target.value })} />
        </label>
      ))}
      <label className="block text-sm font-semibold">
        How will you use the teacher portal?
        <textarea className={inputClass} required rows={3} minLength={10} maxLength={1000}
          disabled={loading} value={fields.reason}
          onChange={(event) => setFields({ ...fields, reason: event.target.value })} />
      </label>
      <label className="hidden" aria-hidden="true">Website
        <input tabIndex={-1} autoComplete="off" value={fields.website}
          onChange={(event) => setFields({ ...fields, website: event.target.value })} />
      </label>
      {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-neutral-900 px-3 py-2.5 font-semibold text-white disabled:opacity-60">
          {loading ? "Creating account…" : "Create beta account"}
        </button>
        <button type="button" disabled={loading} onClick={onCancel} className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm font-semibold">Cancel</button>
      </div>
    </form>
  );
}
