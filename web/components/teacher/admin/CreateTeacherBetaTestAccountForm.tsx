"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createTeacherBetaTestAccount } from "@/lib/actions/teacher-beta-test-account";

export function CreateTeacherBetaTestAccountForm() {
  const router = useRouter();
  const [fields, setFields] = useState({ fullName: "Teacher Beta Test", email: "", password: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ email: string; auditWarning?: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setCreated(null);
    try {
      const result = await createTeacherBetaTestAccount(fields);
      if (!result.ok) { setError(result.error); return; }
      setCreated({ email: result.email, auditWarning: result.auditWarning });
      setFields((current) => ({ ...current, password: "" }));
      router.refresh();
    } catch {
      setError("The request could not be completed. Refresh the teacher list before retrying; the account may have been created.");
    } finally { setPending(false); }
  }

  return (
    <section aria-labelledby="create-beta-test-heading" className="rounded-xl border border-teal-200 bg-teal-50 p-4 sm:p-5">
      <h2 id="create-beta-test-heading" className="text-lg font-bold text-neutral-950">Create beta test account</h2>
      <p className="mt-2 max-w-3xl text-sm text-neutral-700">Choose an unused email and your own password. This separate account opens the simplified teacher workspace with beta permissions. As an administrator, you can create it ready to sign in without an email-confirmation step.</p>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
        {([
          ["fullName", "Test account name", "text", "off", 120],
          ["email", "Test account email", "email", "off", 254],
          ["password", "Password (at least 10 characters)", "password", "new-password", 128],
        ] as const).map(([key, label, type, autoComplete, maxLength]) => (
          <label key={key} className="block text-sm font-semibold text-neutral-900">
            {label}
            <input required type={type} autoComplete={autoComplete} maxLength={maxLength}
              minLength={key === "password" ? 10 : 2} disabled={pending}
              value={fields[key]} onChange={(event) => setFields({ ...fields, [key]: event.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-normal" />
          </label>
        ))}
        <div className="sm:col-span-3">
          <button type="submit" disabled={pending} className="rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-60">
            {pending ? "Creating test account…" : "Create beta test account"}
          </button>
        </div>
      </form>
      {error ? <p role="alert" className="mt-3 text-sm text-red-800">{error}</p> : null}
      {created ? (
        <div role="status" className="mt-4 space-y-2 rounded-lg border border-emerald-300 bg-white p-3 text-sm text-neutral-800">
          <p><strong>{created.email}</strong> is ready. Sign in with the password you chose.</p>
          <p>Open a private browser window to keep this administrator session available.</p>
          <Link href="/login?portal=teacher&next=%2Fteacher%2Fbeta" target="_blank" rel="noreferrer" className="inline-block font-semibold text-teal-900 underline">Open teacher sign in</Link>
          {created.auditWarning ? <p className="text-amber-900">{created.auditWarning}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
