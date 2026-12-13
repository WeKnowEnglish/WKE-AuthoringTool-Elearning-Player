"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resendTeacherInvitationByUserId, setTeacherAccessProfile } from "@/lib/actions/admin-users";
import { setTeacherAccessStatus } from "@/lib/actions/teacher-access-lifecycle";
import type { AdminTeacherSummary } from "@/lib/data/admin-users";
import type { TeacherAccessProfile } from "@/lib/auth/roles";

export function AdminTeachersClient({ teachers }: { teachers: AdminTeacherSummary[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [accessConfirmation, setAccessConfirmation] = useState<AdminTeacherSummary | null>(null);
  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setError(null); setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) { setError(result.error || "The change could not be saved."); return; }
        setMessage(success); setAccessConfirmation(null); router.refresh();
      } catch { setError("The request could not be completed. Refresh the list before trying again."); }
    });
  }
  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-red-700" role="alert">{error}</p> : null}
      {message ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm" role="status">{message}</p> : null}
      {!teachers.length ? <p className="text-sm text-neutral-600">No teacher accounts found.</p> : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="px-3 py-2">Email</th><th className="px-3 py-2">Access profile</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Actions</th></tr>
            </thead>
            <tbody>{teachers.map((teacher) => (
              <tr key={teacher.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-3 py-2 font-mono text-xs">{teacher.email}</td>
                <td className="px-3 py-2 capitalize">{teacher.accessProfile}</td>
                <td className="px-3 py-2 text-xs text-neutral-600">
                  {teacher.isAdmin ? "admin · " : null}{teacher.isBetaTestAccount ? "beta test · " : null}
                  {teacher.accessStatus !== "approved" ? `${teacher.accessStatus} · ` : null}
                  {teacher.mustChangePassword ? "account setup needed" : "password set"}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(["beta", "light", "plus"] as const).map((profile: TeacherAccessProfile) => (
                      <button key={profile} type="button" disabled={pending || teacher.isAdmin || teacher.accessProfile === profile}
                        onClick={() => run(() => setTeacherAccessProfile({ userId: teacher.id, accessProfile: profile }), `Updated teacher access to ${profile}.`)}
                        className="rounded border px-2 py-1 text-xs font-semibold capitalize disabled:opacity-40">{profile}</button>
                    ))}
                    {!teacher.isAdmin && teacher.accessStatus !== "pending" ? (
                      <button type="button" disabled={pending} onClick={() => setAccessConfirmation(teacher)}
                        className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-800 disabled:opacity-40">
                        {teacher.accessStatus === "suspended" ? "Restore access" : "Suspend access"}
                      </button>
                    ) : null}
                    {teacher.mustChangePassword ? (
                      <button type="button" disabled={pending}
                        onClick={() => run(() => resendTeacherInvitationByUserId({ userId: teacher.id }), `Secure invitation resent to ${teacher.email}.`)}
                        className="rounded border border-teal-300 bg-teal-50 px-2 py-1 text-xs font-semibold disabled:opacity-40">Resend invitation</button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {accessConfirmation ? (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4" aria-label="Confirm teacher access change">
          <p className="text-sm font-semibold">{accessConfirmation.accessStatus === "suspended" ? "Restore" : "Suspend"} access for {accessConfirmation.email}?</p>
          <p className="mt-2 text-sm">Their password, classes, students, and saved work will be preserved.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={pending} className="rounded bg-neutral-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
              onClick={() => {
                const status = accessConfirmation.accessStatus === "suspended" ? "approved" : "suspended";
                run(() => setTeacherAccessStatus({ userId: accessConfirmation.id, status }), `${accessConfirmation.email}: access ${status === "approved" ? "restored" : "suspended"}.`);
              }}>Confirm {accessConfirmation.accessStatus === "suspended" ? "restore" : "suspension"}</button>
            <button type="button" disabled={pending} onClick={() => setAccessConfirmation(null)} className="rounded border px-3 py-2 text-sm font-semibold">Cancel</button>
          </div>
        </section>
      ) : null}
      <p className="text-xs text-neutral-500">Beta provides the focused pilot workspace, Light is the standard restricted tier, and Plus includes live hosting. Secure invitations use single-use setup links and preserve existing passwords.</p>
    </div>
  );
}
