"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/teacher/ConfirmDialog";
import { removeStudentFromClass } from "@/lib/actions/teacher-classes";
import type { ClassRosterStudent } from "@/lib/data/teacher-classes";
import { formatRelativeDate } from "@/lib/mastery/teacher-mastery-display";
import type { TeacherClassStudentMasteryPreview } from "@/lib/mastery/teacher-mastery-summary";

type Props = {
  classId: string;
  archived?: boolean;
  students: ClassRosterStudent[];
  masteryByStudentId: Record<string, TeacherClassStudentMasteryPreview>;
  pendingSentencesByStudentId: Record<string, number>;
};

function formatBand(band: string | null): string {
  if (!band) return "—";
  return band.toUpperCase();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : iso;
}

export function ClassRosterTable({
  classId,
  archived = false,
  students,
  masteryByStudentId,
  pendingSentencesByStudentId,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [pendingRemoval, setPendingRemoval] = useState<{ studentId: string; displayName: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirmRemoval = () => {
    const target = pendingRemoval;
    if (!target) return;
    setError(null);
    startTransition(async () => {
      const result = await removeStudentFromClass(classId, target.studentId);
      if (!result.ok) {
        setError(result.error);
        setPendingRemoval(null);
        return;
      }
      window.location.reload();
    });
  };

  return (
    <div className="overflow-x-auto rounded border bg-white">
      <ConfirmDialog
        open={pendingRemoval !== null}
        title={pendingRemoval ? `Remove ${pendingRemoval.displayName} from this class?` : "Remove student?"}
        message="They will lose access to this class's homework and lessons. Their account is not deleted, and they can rejoin with the class code."
        confirmLabel="Remove student"
        tone="danger"
        busy={isPending}
        onConfirm={confirmRemoval}
        onCancel={() => setPendingRemoval(null)}
      />
      {error ? <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p> : null}
      <table className="min-w-full text-left text-sm">
        <thead className="border-b bg-neutral-50 text-neutral-700">
          <tr>
            <th className="px-4 py-3 font-semibold">Student</th>
            <th className="px-4 py-3 font-semibold">Username</th>
            <th className="px-4 py-3 font-semibold" title="The student’s learning level">Level</th>
            <th className="px-4 py-3 font-semibold">Enrolled</th>
            <th className="px-4 py-3 font-semibold" title="Recent practice results and skills that may need attention">Activity</th>
            <th className="px-4 py-3 font-semibold">Writing</th>
            <th className="px-4 py-3 font-semibold">Last active</th>
            <th className="px-4 py-3 font-semibold">Progress</th>
            <th className="px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.length === 0 ? (
            <tr>
              <td colSpan={9} className="px-4 py-6 text-neutral-600">
                No students yet. Share the join code so students can enroll.
              </td>
            </tr>
          ) : (
            students.map((student) => {
              const mastery = masteryByStudentId[student.studentId];
              const dueCount = mastery?.dueReviewCount ?? 0;
              const weakCount = mastery?.weakWordCount ?? 0;
              const pendingSentenceCount = pendingSentencesByStudentId[student.studentId] ?? 0;
              const progressHref = `/teacher/classes/${classId}/students/${student.studentId}`;
              const writingHref = `${progressHref}?tab=writing`;

              return (
                <tr
                  key={student.studentId}
                  className={`border-b last:border-b-0 ${
                    dueCount > 0 || pendingSentenceCount > 0 ? "bg-amber-50/60" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-medium">
                    <Link href={progressHref} className="text-blue-700 underline">
                      {student.displayName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{student.username}</td>
                  <td className="px-4 py-3">{formatBand(student.learningBand)}</td>
                  <td className="px-4 py-3 text-neutral-600">{formatDate(student.enrolledAt)}</td>
                  <td className="px-4 py-3">
                    {mastery && mastery.recordCount > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {dueCount > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                            {dueCount} due
                          </span>
                        )}
                        {weakCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-900">
                            {weakCount} weak
                          </span>
                        )}
                        {dueCount === 0 && weakCount === 0 && (
                          <span className="text-xs text-neutral-500">On track</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-neutral-500">No data</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {pendingSentenceCount > 0 ? (
                      <Link
                        href={writingHref}
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 underline"
                      >
                        {pendingSentenceCount} pending
                      </Link>
                    ) : (
                      <span className="text-xs text-neutral-500">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {formatRelativeDate(mastery?.latestUpdatedAt ?? null)}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={progressHref} className="text-sm font-semibold text-blue-700 underline">
                      View progress
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={isPending || archived}
                      onClick={() => setPendingRemoval({ studentId: student.studentId, displayName: student.displayName })}
                      className="text-sm font-semibold text-red-700 underline disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
